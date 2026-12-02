import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto'
import { access, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { AuthError } from '../auth/auth-service.mjs'

const capacity = 80 * 1024 * 1024
const filename = 'cards-vault-backups.sqlite'
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i

function open(directory) {
  const db = new DatabaseSync(path.join(directory, filename))
  db.exec('PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS backups(account TEXT PRIMARY KEY, revision TEXT NOT NULL, nonce BLOB NOT NULL, tag BLOB NOT NULL, ciphertext BLOB NOT NULL)')
  return db
}

export async function deleteVaultBackup(directory, account) {
  try { await access(path.join(directory, filename)) }
  catch (error) { if (error.code === 'ENOENT') return; throw error }
  const db = open(directory)
  try { db.prepare('DELETE FROM backups WHERE account=?').run(account) } finally { db.close() }
}

async function readSnapshot(request) {
  const tooLarge = () => new AuthError('备份超过容量，本机资料仍保留', 413, 'VAULT_QUOTA')
  if (Number(request.headers['content-length']) > capacity) throw tooLarge()
  let size = 0
  const chunks = []
  for await (const chunk of request) {
    size += chunk.length
    if (size > capacity) throw tooLarge()
    chunks.push(chunk)
  }
  const value = Buffer.concat(chunks)
  if (!value.subarray(0, 8).equals(Buffer.from('bplist00'))) {
    throw new AuthError('备份格式无效', 400, 'INVALID_SNAPSHOT')
  }
  return value
}

// The authenticated Cards identity owns the snapshot across phone number changes.
export async function handleVaultBackup(request, response, action, credential, service, sendJson) {
  const statusOnly = action === 'vault/status'
  if (!statusOnly && action !== 'vault/snapshot') return false
  const write = !statusOnly && request.method === 'POST'
  if (!write && request.method !== 'GET') throw new AuthError('请求方法不支持', 405, 'METHOD_NOT_ALLOWED')
  const secret = process.env.CARDS_VAULT_BACKUP_MASTER_KEY
  if (!/^[a-f0-9]{64}$/i.test(secret ?? '')) throw new AuthError('云备份暂不可用', 503, 'VAULT_UNAVAILABLE')
  response.setHeader('Cache-Control', 'private, no-store')
  await service.withSession(credential, async ({ user, session }) => {
    if (!user.phone || session.method !== 'phone') throw new AuthError('请用绑定的手机号验证后继续', 403, 'PHONE_REQUIRED')
    const account = user.id
    const key = hkdfSync('sha256', Buffer.from(secret, 'hex'), Buffer.from(account), Buffer.from('cards-backup/v1'), 32)
    if (write && request.headers['content-type'] !== 'application/octet-stream') throw new AuthError('备份格式无效', 415, 'INVALID_SNAPSHOT')
    const base = request.headers['x-backup-base']
    if (write && base !== 'none' && !uuid.test(base ?? '')) throw new AuthError('缺少备份版本', 400, 'INVALID_REVISION')
    const bytes = write ? await readSnapshot(request) : null
    await mkdir(service.directory, { recursive: true, mode: 0o700 })
    const db = open(service.directory)
    try {
      // Refuse all backup traffic if the deployment accidentally replaced its escrow key.
      db.exec('CREATE TABLE IF NOT EXISTS escrow(id INTEGER PRIMARY KEY CHECK (id=1), verifier TEXT NOT NULL)')
      const verifier = createHmac('sha256', Buffer.from(secret, 'hex')).update('cards-vault-key-check/v1').digest('hex')
      db.prepare('INSERT INTO escrow VALUES(1, ?) ON CONFLICT(id) DO NOTHING').run(verifier)
      if (db.prepare('SELECT verifier FROM escrow WHERE id=1').get().verifier !== verifier) {
        throw new AuthError('云备份密钥暂不可用，已有备份已保留', 503, 'VAULT_KEY_UNAVAILABLE')
      }
      const meta = db.prepare('SELECT revision FROM backups WHERE account=?').get(account)
      if (statusOnly) {
        sendJson(response, 200, { revision: meta?.revision ?? null, capacity })
      } else if (write) {
        const revision = request.headers['x-backup-version']
        if (!uuid.test(revision ?? '') || revision === base) throw new AuthError('备份版本无效', 400, 'INVALID_REVISION')
        const nonce = randomBytes(12)
        const cipher = createCipheriv('aes-256-gcm', key, nonce)
        cipher.setAAD(Buffer.from(account + '/' + revision))
        const encrypted = Buffer.concat([cipher.update(bytes), cipher.final()])
        const tag = cipher.getAuthTag()
        const changed = base === 'none'
          ? db.prepare('INSERT INTO backups VALUES(?,?,?,?,?) ON CONFLICT(account) DO NOTHING').run(account, revision, nonce, tag, encrypted)
          : db.prepare('UPDATE backups SET revision=?, nonce=?, tag=?, ciphertext=? WHERE account=? AND revision=?').run(revision, nonce, tag, encrypted, account, base)
        if (!changed.changes) throw new AuthError('云端版本已变化，已保留原备份', 409, 'VAULT_CONFLICT')
        sendJson(response, 200, { revision, capacity })
      } else {
        const row = db.prepare('SELECT * FROM backups WHERE account=?').get(account)
        if (!row) throw new AuthError('暂无云备份', 404, 'NO_BACKUP')
        const decipher = createDecipheriv('aes-256-gcm', key, row.nonce)
        decipher.setAAD(Buffer.from(account + '/' + row.revision))
        decipher.setAuthTag(row.tag)
        const payload = Buffer.concat([decipher.update(row.ciphertext), decipher.final()])
        response.writeHead(200, { 'Content-Type': 'application/octet-stream', 'X-Backup-Revision': row.revision, 'Content-Length': payload.length })
        response.end(payload)
      }
    } finally { db.close() }
  })
  return true
}
