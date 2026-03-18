-- Add invitation tracking to users table
-- This migration adds fields to track employee invitation status for the magic link system

ALTER TABLE public.users 
ADD COLUMN invitation_status character varying DEFAULT 'none'::character varying,
ADD COLUMN invitation_sent_at timestamp with time zone,
ADD COLUMN last_invitation_sent_at timestamp with time zone;

-- Create index for faster queries on invitation status
CREATE INDEX users_invitation_status_idx ON public.users(invitation_status);
CREATE INDEX users_invitation_sent_at_idx ON public.users(invitation_sent_at);

-- Comment for documentation
COMMENT ON COLUMN public.users.invitation_status IS 'Tracks invitation status: none, pending_invite, invite_sent, accepted, expired';
COMMENT ON COLUMN public.users.invitation_sent_at IS 'Timestamp when the invitation was created';
COMMENT ON COLUMN public.users.last_invitation_sent_at IS 'Timestamp of the last invitation reminder sent';
