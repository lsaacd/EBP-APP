-- Optional visitor-facing public contact details on churches (phone, WhatsApp, email, website/social).
-- Keeps existing `contact_info` strictly private for admin verification only.
ALTER TABLE churches ADD COLUMN public_phone TEXT;
ALTER TABLE churches ADD COLUMN public_whatsapp TEXT;
ALTER TABLE churches ADD COLUMN public_email TEXT;
ALTER TABLE churches ADD COLUMN public_website TEXT;
