import { deleteVaultBackup } from '../cards-account/vault-backup.mjs'
import { familyOwnerLifecycle } from '../family-sharing/lifecycle.mjs'
import { mergeCareJourneyAccounts } from '../care-journey/account-merge.mjs'
import {recognitionOwnerLifecycle} from '../ai/recognition-lifecycle.mjs'
import path from 'node:path'
import { access, unlink } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import { JsonStore } from '../auth/storage/json-store.mjs'
import { accountTransaction, withStorageLock } from '../auth/storage/transaction.mjs'
import { activeUsageMeter } from '../usage/ai-meter.mjs'

export const accountCollections = [
  ['food-observations.json', 'preferences'],
  ['food-observations.json', 'observations'],
  ['care-journey.json', 'accounts'],
  ['care-tool-templates.json', 'templates'],
  ['care-handoff-shares.json', 'shares'],
  ['help-conversations.json', 'sessions'],
  ['nurse-drafts.json', 'drafts'],
  ['nurse-drafts.json', 'usage'],
  ['ai-business-drafts.json', 'drafts'],
  ['front-desk-records.json', 'contexts'],
  ['front-desk-records.json', 'messages'],
  ['visit-ai-candidates.json', 'candidates'],
  ['visit-update-candidates.json', 'candidates'],
  ['visit-sheets.json', 'reports'],
  ['health-profile-sections.json', 'sections'],
  ['child-profile-list-state.json', 'members'],
  ['child-profile-list-state.json', 'requests'],
  ['family-members.json', 'members'],
  ['health-events.json', 'events'],
  ['health-event-records.json', 'records'],
  ['event-attachments.json', 'attachments'],
  ['health-record-organizations.json', 'organizations'],
  ['health-record-previews.json', 'previews'],
  ['health-organization-state.json', 'events'],
  ['health-profile-facts.json', 'facts'],
  ['growth-measurements.json', 'measurements'],
  ['health-information-candidates.json', 'candidates'],
  ['online-consultations.json', 'consultations'],
  ['quick-record-requests.json', 'requests'],
  ['quick-record-photo-drafts.json', 'photos'],
  ['routine-preferences.json', 'preferences'],
  ['routine-templates.json', 'templates'],
  ['routine-templates.json', 'dailyRules'],
  ['routine-templates.json', 'dailyOperations'],
  ['routine-overrides.json', 'overrides'],
  ['medication-reminders.json', 'reminders'],
  ['desensitization-tests.json', 'tasks'],
  ['desensitization-tests.json', 'records']
]

export class AccountDataService {
  constructor({ dataDirectory }) {
    this.dataDirectory = dataDirectory
    this.journal = new JsonStore(path.join(dataDirectory, 'account-data-operations.json'), { merges: [] })
  }

  store(file, collection) {
    return new JsonStore(path.join(this.dataDirectory, file), { [collection]: [] })
  }

  async mergeGuest(guestAccountId, accountId, now = new Date()) {
    const result=await accountTransaction(this.dataDirectory, () => this.mergeGuestTransaction(guestAccountId, accountId, now))
    if(guestAccountId.startsWith('guest:')&&guestAccountId!==accountId)await recognitionOwnerLifecycle(this.dataDirectory,guestAccountId,{mergeInto:accountId})
    if(guestAccountId.startsWith('guest:')&&guestAccountId!==accountId)activeUsageMeter()?.merge(guestAccountId, accountId)
    return result
  }

  async mergeGuestTransaction(guestAccountId, accountId, now) {
    if (!guestAccountId.startsWith('guest:') || guestAccountId === accountId) return { merged: false, idempotent: true }
    const operationId = `${guestAccountId}->${accountId}`
    const journal = await this.journal.read()
    if (journal.merges.some((item) => item.guestAccountId === guestAccountId && item.accountId !== accountId)) {
      throw Object.assign(new Error('历史记录已经合并到其他账户'), { status: 409, code: 'GUEST_ALREADY_MERGED' })
    }
    if (journal.merges.some((item) => item.id === operationId && item.status === 'completed')) {
      return { merged: false, idempotent: true }
    }
    await this.journal.update((data) => ({
      ...data,
      merges: data.merges.some((item) => item.id === operationId)
        ? data.merges
        : [...data.merges, { id: operationId, guestAccountId, accountId, status: 'in_progress', startedAt: now.toISOString() }]
    }))
    await familyOwnerLifecycle(this.dataDirectory,guestAccountId,{mergeInto:accountId})
    await mergeCareJourneyAccounts(this.dataDirectory,guestAccountId,accountId,now)
    for (const [file, collection] of accountCollections.filter(([file])=>file!=='care-journey.json')) {
      await this.store(file, collection).update((data) => ({
        ...data,
        [collection]: (data[collection] ?? []).map((item) => item.accountId === guestAccountId ? { ...item, accountId } : item)
      }))
    }
    await this.store('feedback/records.json', 'feedback').update((data) => Object.fromEntries(Object.entries(data).map(([key, value]) => [key,
      Array.isArray(value) ? value.map((item) => item.accountId === guestAccountId ? { ...item, accountId } : item) : value
    ])))
    await this.journal.update((data) => ({
      ...data,
      merges: data.merges.map((item) => item.id === operationId ? { ...item, status: 'completed', completedAt: now.toISOString() } : item)
    }))
    return { merged: true, idempotent: false }
  }

  async deleteAccount(accountId) {
    return withStorageLock(async()=>{
    await deleteVaultBackup(this.dataDirectory, accountId)
    await familyOwnerLifecycle(this.dataDirectory,accountId)
    await recognitionOwnerLifecycle(this.dataDirectory,accountId)
    const dailyRules = (await this.store('routine-templates.json', 'dailyRules').read()).dailyRules ?? []
    const ownedRuleIds = new Set(dailyRules.filter(rule => rule.accountId === accountId).map(rule => rule.id))
    const databasePath = path.join(this.dataDirectory, 'routine-instances.sqlite')
    try {
      await access(databasePath)
      const db = new DatabaseSync(databasePath)
      try {
        db.exec('PRAGMA busy_timeout=5000')
        for (const id of ownedRuleIds) {
          db.prepare('DELETE FROM generation_cursors WHERE rule_id=?').run(id)
          db.prepare('DELETE FROM instances WHERE rule_id=?').run(id)
        }
        db.prepare('DELETE FROM generation_cursors WHERE rule_id IN (SELECT rule_id FROM instances WHERE account_id=?)').run(accountId)
        db.prepare('DELETE FROM instances WHERE account_id=?').run(accountId)
      } finally { db.close() }
    } catch (error) { if (error.code !== 'ENOENT') throw error }
    const storageKeys = new Set()
    for (const [file, collection] of [['event-attachments.json', 'attachments'], ['quick-record-photo-drafts.json', 'photos']]) {
      const data = await this.store(file, collection).read()
      for (const item of data[collection] ?? []) {
        if (item.accountId === accountId && item.storageKey) storageKeys.add(path.basename(item.storageKey))
      }
    }
    for (const [file, collection] of accountCollections) {
      await this.store(file, collection).update((data) => ({
        ...data,
        [collection]: (data[collection] ?? []).filter((item) => item.accountId !== accountId)
      }))
    }
    await new JsonStore(path.join(this.dataDirectory,'care-journey.json'),{accounts:[]}).update(data=>({...data,merges:(data.merges??[]).filter(x=>x.guestAccountId!==accountId&&x.accountId!==accountId)}))
    await Promise.all([...storageKeys].map((storageKey) =>
      unlink(path.join(this.dataDirectory, 'quick-record-photo-files', storageKey)).catch(() => undefined)
    ))
    activeUsageMeter()?.remove(accountId)
    })
  }
}
