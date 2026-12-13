create policy "signed-in users can read questions" on questions
       for select to authenticated
         using (true);

create policy "users can read own row, staff can read all rows" on staff
       for select
        to authenticated
         using (user_id = auth.uid() or (select is_staff()));

create policy "staff can update staff rows" on staff
       for update
        to authenticated
         using ((select is_staff()))
           with check ((select is_staff()));

create policy "users can apply for staff access" on staff
       for insert
       to authenticated
       with check (user_id = auth.uid() and approved = false);

create policy "staff can delete staff rows" on staff
       for delete
       to authenticated
       using ((select is_staff()));

create policy "staff or checked-in users can read events" on events
       for select
         to authenticated
         using ((select is_staff()) or exists (
            select 1 from check_ins
            where check_ins.event_id = events.id
            and check_ins.user_id = auth.uid()
         ));

create policy "staff can create events" on events
  for insert
  to authenticated
  with check ((select is_staff()));

create policy "staff can update events" on events
  for update
                        to authenticated
                        using ((select is_staff()))
      with check ((select is_staff()));

create policy "staff can delete events" on events
  for delete
to authenticated
  using ((select is_staff()));

create policy "users can read own check-ins, staff can read all" on check_ins
  for select
  to authenticated
  using (user_id = auth.uid() or (select is_staff()));