import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from './config';
import type { Remote, RemotePlayer, Unlock } from '../lib/remote';
import type { XpRecord } from '../lib/character/xp';
import { batches, plain } from '../lib/remote';
import type { Character } from '../lib/character/calc';
import type { WorldEntry } from '../lib/world';
import { normalizeCampaign, type Campaign } from '../lib/campaign';

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
});

function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

type Row = { id: string; data: unknown };
const rows = <T>(list: Row[] | null): T[] =>
  (list ?? []).filter((r) => r.data && typeof r.data === 'object').map((r) => ({ ...(r.data as object), id: r.id }) as T);

export interface SessionInfo {
  uid: string;
  email: string;
  isDm: boolean;
  approved: boolean;
  nick: string;
}

/** Stav přihlášeného: je DM? schválil ho DM? */
export async function sessionInfo(): Promise<SessionInfo | null> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  const [dm, prof] = await Promise.all([
    supabase.rpc('is_dm'),
    supabase.from('profiles').select('nick, approved').eq('id', user.id).maybeSingle(),
  ]);
  let p = prof.data as { nick: string; approved: boolean } | null;
  if (!p) {
    // profil vzniká při prvním přihlášení (přezdívka z registrace)
    const nick = String(user.user_metadata?.nick ?? '').slice(0, 60);
    await supabase.from('profiles').insert({ id: user.id, nick });
    p = { nick, approved: true };
  }
  return { uid: user.id, email: user.email ?? '', isDm: dm.data === true, approved: p.approved, nick: p.nick };
}

/** Obsah z knih a odemčené bytosti (server pošle jen to, na co má hráč nárok). */
export async function loadContent(): Promise<{ ext: unknown[]; bestiar: unknown[] }> {
  const [c, m] = await Promise.all([
    supabase.from('content').select('key, data').order('key'),
    supabase.from('creatures').select('id, data'),
  ]);
  const ext = check(c as { data: { key: string; data: unknown[] }[]; error: null }).flatMap((r) => (Array.isArray(r.data) ? r.data : []));
  const bestiar = (check(m as { data: Row[]; error: null }) ?? []).map((r) => r.data);
  return { ext, bestiar };
}

export function makeRemote(s: SessionInfo): Remote {
  const uid = s.uid;
  return {
    uid,
    isDm: s.isDm,
    nick: s.nick,
    email: s.email,
    async saveNick(nick) {
      check(await supabase.from('profiles').update({ nick: nick.slice(0, 60) }).eq('id', uid));
    },
    async signOut() {
      await supabase.auth.signOut();
      location.reload();
    },

    async listCharacters() {
      return rows<Character>(check(await supabase.from('characters').select('id, data').eq('owner', uid)));
    },
    async putCharacter(c) {
      check(await supabase.from('characters').upsert({ owner: uid, id: c.id, data: plain(c), updated_at: new Date().toISOString() }));
    },
    async deleteCharacter(id) {
      check(await supabase.from('characters').delete().eq('owner', uid).eq('id', id));
    },

    async listNotes() {
      return rows<WorldEntry>(check(await supabase.from('notes').select('id, data').eq('owner', uid)));
    },
    async putNote(e) {
      check(await supabase.from('notes').upsert({ owner: uid, id: e.id, data: plain(e), updated_at: new Date().toISOString() }));
    },
    async deleteNote(id) {
      check(await supabase.from('notes').delete().eq('owner', uid).eq('id', id));
    },
    async listWorld(cid) {
      return rows<WorldEntry>(check(await supabase.from('campaign_world').select('id, data').eq('campaign_id', cid)));
    },
    async putWorld(cid, e) {
      check(await supabase.from('campaign_world').upsert({ campaign_id: cid, id: e.id, data: plain(e), updated_at: new Date().toISOString() }));
    },
    async putWorldMany(cid, list) {
      const at = new Date().toISOString();
      for (const part of batches(list, 40)) {
        check(await supabase.from('campaign_world').upsert(part.map((e) => ({ campaign_id: cid, id: e.id, data: plain(e), updated_at: at }))));
      }
    },
    async deleteWorld(cid, id) {
      check(await supabase.from('campaign_world').delete().eq('campaign_id', cid).eq('id', id));
    },

    async listCampaigns() {
      return rows<Campaign>(check(await supabase.from('campaigns').select('id, data'))).map((k) => normalizeCampaign(k));
    },
    async putCampaign(k) {
      check(await supabase.from('campaigns').upsert({ id: k.id, data: plain(k), updated_at: new Date().toISOString() }));
    },
    async deleteCampaign(id) {
      check(await supabase.from('campaigns').delete().eq('id', id));
    },
    async listPlayers() {
      const list = check(await supabase.from('profiles').select('id, nick, approved, created_at')) as { id: string; nick: string; approved: boolean; created_at: string }[];
      return list.filter((p) => p.id !== uid).map((p): RemotePlayer => ({ uid: p.id, nick: p.nick, approved: p.approved, since: Date.parse(p.created_at) || 0 }));
    },
    async listAllCharacters() {
      const list = check(await supabase.from('characters').select('owner, id, data')) as { owner: string; id: string; data: Character }[];
      return list.filter((r) => r.data && typeof r.data === 'object').map((r) => ({ owner: r.owner, character: { ...r.data, id: r.id } }));
    },
    async setApproved(player, value) {
      check(await supabase.rpc('set_approved', { player, value }));
    },
    async listUnlocks() {
      const list = check(await supabase.from('unlocks').select('owner, character_id, creature_id, campaign_id')) as { owner: string; character_id: string; creature_id: string; campaign_id: string | null }[];
      return list.map((u): Unlock => ({ owner: u.owner, characterId: u.character_id, creatureId: u.creature_id, campaignId: u.campaign_id ?? undefined }));
    },
    async unlock(list) {
      if (!list.length) return;
      check(await supabase.from('unlocks').upsert(list.map((u) => ({ owner: u.owner, character_id: u.characterId, creature_id: u.creatureId, campaign_id: u.campaignId ?? null }))));
    },
    async relock(u) {
      check(await supabase.from('unlocks').delete().eq('owner', u.owner).eq('character_id', u.characterId).eq('creature_id', u.creatureId));
    },
    async myCampaignNames() {
      // funkce v databázi vrací jen názvy; dokud není nainstalovaná, hráč neuvidí nic
      const { data, error } = await supabase.rpc('moje_kampane');
      if (error || !Array.isArray(data)) return [];
      return (data as { name?: unknown }[]).map((r) => String(r.name ?? '')).filter(Boolean);
    },
    async listXp() {
      const list = check(await supabase.from('xp').select('owner, character_id, total, log')) as { owner: string; character_id: string; total: number; log: unknown }[];
      return list.map((r): XpRecord => ({ owner: r.owner, characterId: r.character_id, total: Number(r.total) || 0, log: Array.isArray(r.log) ? r.log : [] }));
    },
    async putXp(r) {
      check(await supabase.from('xp').upsert({ owner: r.owner, character_id: r.characterId, total: r.total, log: plain(r.log), updated_at: new Date().toISOString() }));
    },
  };
}
