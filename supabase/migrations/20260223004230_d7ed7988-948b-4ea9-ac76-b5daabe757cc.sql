
ALTER TABLE public.exams
ADD COLUMN ai_pre_analysis text,
ADD COLUMN ai_attention_points jsonb,
ADD COLUMN ai_suggested_conduct jsonb;
