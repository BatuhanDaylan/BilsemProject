-- Hesap silme (Apple: uygulama içinden açılan hesap uygulama içinden silinebilmeli; KVKK silme hakkı).
-- Veli yalnızca KENDİ hesabını siler: auth.users satırı → children (on delete cascade) → skill_stats + answers.
-- security definer: istemci auth.users'a yazamaz; fonksiyon yalnızca auth.uid()'i siler, parametre almaz.
-- search_path boş: security definer fonksiyonda adlar yalnızca tam nitelikli (auth.uid, auth.users) çözülür.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'giriş gerekli' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
