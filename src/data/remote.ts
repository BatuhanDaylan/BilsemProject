import { sanitizeProfile, type Profile } from '@/core/adaptive';
import type { BankQuestion } from '@/core/bank';
import { validateBankItem } from '@/core/bankValidation';
import { parseReady, type ReadyQuestion } from '@/core/ready';
import type { RawReport } from '@/core/report';
import { fromRows, type VariantStats } from '@/core/variantStats';
import type { AnswerRow } from './outboxCore';
import { supabase } from './supabase';

export type { AnswerRow };

export type Child = { id: string; name: string; grade: number };

export async function listChildren(): Promise<Child[]> {
  const { data, error } = await supabase.from('children').select('id, name, grade').order('created_at');
  if (error) throw error;
  return data;
}

export async function addChild(name: string, grade: number): Promise<Child> {
  const { data, error } = await supabase
    .from('children')
    .insert({ name: name.trim(), grade })
    .select('id, name, grade')
    .single();
  if (error) throw error;
  return data;
}

/** Çocuk profilini kalıcı siler; beceri özeti ve cevap günlüğü de DB'de zincirleme silinir (on delete cascade). */
export async function deleteChild(childId: string): Promise<void> {
  const { error } = await supabase.from('children').delete().eq('id', childId);
  if (error) throw error;
}

/** Velinin hesabını ve tüm çocuk verisini kalıcı siler (delete_my_account(): yalnızca oturumdaki veli). */
export async function deleteMyAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
}

/** Hesap silindikten sonra: sunucuda kullanıcı yok, yalnızca cihazdaki oturumu kapat. */
export async function endLocalSession(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' });
}

export async function fetchProfile(childId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('skill_stats')
    .select('skill, ability, attempts, correct')
    .eq('child_id', childId);
  if (error) throw error;
  return sanitizeProfile(Object.fromEntries(data.map(({ skill, ...stat }) => [skill, stat])));
}

/** Beceri+tip bazında başarı, cevap günlüğünden (variant_stats SQL fonksiyonu). */
export async function fetchVariantStats(childId: string): Promise<VariantStats> {
  const { data, error } = await supabase.rpc('variant_stats', { cid: childId });
  if (error) throw error;
  return fromRows(Array.isArray(data) ? data : []);
}

/** Tekrar gönderimde çift kayıt olmaz: id istemcide üretilir, çakışma yok sayılır. */
export async function pushAnswers(rows: AnswerRow[]): Promise<void> {
  if (!rows.length) return;
  // Kuyrukta tipi olmayan eski satırlar da olabilir: toplu eklemede sütunlar aynı olsun diye boşu null yap.
  const normalized = rows.map((r) => ({ ...r, variant: r.variant ?? null }));
  const { error } = await supabase.from('answers').upsert(normalized, { onConflict: 'id', ignoreDuplicates: true });
  if (error) throw error;
}

/** Eski cihaz yeni özeti ezemez: DB trigger'ı attempts'ı geri götüren güncellemeyi atlar. */
export async function pushProfile(childId: string, profile: Profile): Promise<void> {
  const rows = Object.entries(profile).map(([skill, s]) => ({ child_id: childId, skill, ...s }));
  const { error } = await supabase.from('skill_stats').upsert(rows, { onConflict: 'child_id,skill' });
  if (error) throw error;
}

/** Onaylı soru bankası (RLS yalnızca status='approved' döndürür). Bozuk satır atlanır, liste düşmez. */
export async function fetchBank(): Promise<BankQuestion[]> {
  const { data, error } = await supabase
    .from('questions')
    .select('id, skill, difficulty, instruction, content, options, answer_index, explanation');
  if (error) throw error;
  return data.flatMap((row) => {
    const v = validateBankItem({ ...row, answerIndex: row.answer_index }, row.skill);
    return v.ok ? [{ ...v.item, id: row.id }] : [];
  });
}

/** Hazır görselli sorular (yalnız etkin olanlar). Sunucu tek istekte en fazla 1000 satır verir: sayfa sayfa çek. */
export async function fetchReady(): Promise<ReadyQuestion[]> {
  const PAGE = 1000;
  const out: ReadyQuestion[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('ready_questions')
      .select('id, skill, variant, difficulty, prompt, note, image, study, options, answer')
      .eq('active', true)
      .order('id')
      .range(from, from + PAGE - 1);
    if (error) throw error;
    for (const row of data) {
      const r = parseReady(row);
      if (r) out.push(r);
    }
    if (data.length < PAGE) return out;
  }
}

/** Veli paneli raporu (child_report SQL fonksiyonu; RLS: yalnızca kendi çocuğu). */
export async function fetchReport(childId: string, days = 7): Promise<RawReport> {
  const { data, error } = await supabase.rpc('child_report', { cid: childId, p_days: days });
  if (error) throw error;
  return data as RawReport;
}
