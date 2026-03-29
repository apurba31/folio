-- Optional member-authored profile text (editable via PUT /api/users/me).
ALTER TABLE member_profiles ADD COLUMN bio TEXT;
