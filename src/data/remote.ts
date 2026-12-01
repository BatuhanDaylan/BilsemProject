import { sanitizeProfile, type Profile } from '@/core/adaptive';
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

export async function fetchProfile(childId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('skill_stats')
    .select('skill, ability, attempts, correct')
    .eq('child_id', childId);
  if (error) throw error;
  return sanitizeProfile(Object.fromEntries(data.map(({ skill, ...stat }) => [skill, stat])));
}

/** Tekrar gönderimde çift kayıt olmaz: id istemcide üretilir, çakışma yok sayılır. */
export async function pushAnswers(rows: AnswerRow[]): Promise<void> {
  if (!rows.length) return;
  const { error } = await supabase.from('answers').upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
  if (error) throw error;
}

/** Eski cihaz yeni özeti ezemez: DB trigger'ı attempts'ı geri götüren güncellemeyi atlar. */
export async function pushProfile(childId: string, profile: Profile): Promise<void> {
  const rows = Object.entries(profile).map(([skill, s]) => ({ child_id: childId, skill, ...s }));
  const { error } = await supabase.from('skill_stats').upsert(rows, { onConflict: 'child_id,skill' });
  if (error) throw error;
}
