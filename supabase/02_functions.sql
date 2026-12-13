create or replace function is_staff()
    returns boolean
    language sql
    stable
    security definer
    set search_path = ''
as
$$
select exists (select 1
               from public.staff
               where user_id = auth.uid()
                 and approved);
$$;

create or replace function check_in(p_code text)
    returns setof public.events
    language sql
    security definer
    set search_path = ''
as
$$
insert into public.check_ins (user_id, event_id)
select auth.uid(), id
from public.events
where code = upper(trim(p_code))
on conflict do nothing;

select *
from public.events
where code = upper(trim(p_code));
$$;

revoke execute on function check_in(text) from public, anon;
grant
    execute
    on
    function
    check_in
    (text) to authenticated;