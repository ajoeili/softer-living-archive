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

