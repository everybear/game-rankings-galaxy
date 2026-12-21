CREATE TABLE public.contact_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 username text NOT NULL DEFAULT '' CHECK (char_length(username) <= 80),
 reply_email text NOT NULL DEFAULT '' CHECK (char_length(reply_email) <= 254),
 subject text NOT NULL CHECK (char_length(subject) BETWEEN 3 AND 150),
 message text NOT NULL CHECK (char_length(message) BETWEEN 10 AND 3000),
 status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','handled')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.contact_messages TO authenticated;
GRANT UPDATE (status) ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Managers read contact messages" ON public.contact_messages FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'team_manager')));
CREATE POLICY "Managers handle contact messages" ON public.contact_messages FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'team_manager'))) WITH CHECK ((select public.has_role((select auth.uid()), 'team_manager')));
CREATE POLICY "Managers remove contact messages" ON public.contact_messages FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'team_manager')));
CREATE INDEX contact_messages_newest_idx ON public.contact_messages (created_at DESC, id DESC);