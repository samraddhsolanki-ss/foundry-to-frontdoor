ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS friend_code text UNIQUE DEFAULT upper(substr(md5(gen_random_uuid()::text),1,8));
UPDATE public.profiles SET friend_code = upper(substr(md5(gen_random_uuid()::text),1,8)) WHERE friend_code IS NULL;

CREATE TABLE public.friendships (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  friend_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, friend_id),
  CHECK (user_id <> friend_id)
);
CREATE INDEX friendships_friend_id_idx ON public.friendships(friend_id);
GRANT SELECT, DELETE ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "friendships select own" ON public.friendships FOR SELECT TO authenticated USING ((select auth.uid()) IN (user_id, friend_id));
CREATE POLICY "friendships delete own" ON public.friendships FOR DELETE TO authenticated USING ((select auth.uid()) IN (user_id, friend_id));

CREATE OR REPLACE FUNCTION public.add_friend(_code text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); fid uuid; fname text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT id, full_name INTO fid, fname FROM profiles WHERE friend_code = upper(trim(_code));
  IF fid IS NULL THEN RAISE EXCEPTION 'No one has that friend code'; END IF;
  IF fid = me THEN RAISE EXCEPTION 'That is your own code'; END IF;
  INSERT INTO friendships(user_id, friend_id) VALUES (least(me,fid), greatest(me,fid)) ON CONFLICT DO NOTHING;
  RETURN fname;
END $$;

CREATE OR REPLACE FUNCTION public.friend_leaderboard(_week_start timestamptz)
RETURNS TABLE(user_id uuid, name text, is_me boolean, week_total bigint, goal_days bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH people AS (
    SELECT auth.uid() AS id
    UNION SELECT CASE WHEN f.user_id = auth.uid() THEN f.friend_id ELSE f.user_id END
    FROM friendships f WHERE auth.uid() IN (f.user_id, f.friend_id)
  ), daily AS (
    SELECT d.user_id, date_trunc('day', d.logged_at - (_week_start - date_trunc('day', _week_start))) AS day, sum(d.millilitres) AS total
    FROM drink_logs d JOIN people p ON p.id = d.user_id
    WHERE d.logged_at >= _week_start AND d.logged_at < _week_start + interval '7 days'
    GROUP BY 1, 2
  )
  SELECT p.id, coalesce(nullif(pr.full_name,''),'Friend'), p.id = auth.uid(),
    coalesce((SELECT sum(total) FROM daily WHERE daily.user_id = p.id),0)::bigint,
    (SELECT count(*) FROM daily WHERE daily.user_id = p.id AND daily.total >= coalesce(g.millilitres,2000))::bigint
  FROM people p JOIN profiles pr ON pr.id = p.id LEFT JOIN goals g ON g.user_id = p.id
  WHERE auth.uid() IS NOT NULL
  ORDER BY 4 DESC;
$$;
REVOKE EXECUTE ON FUNCTION public.add_friend(text), public.friend_leaderboard(timestamptz) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.add_friend(text), public.friend_leaderboard(timestamptz) TO authenticated;