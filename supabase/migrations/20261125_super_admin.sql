ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('COLLECTOR', 'MANAGER', 'BUYER', 'SUPER_ADMIN'));
