-- CreateIndex
INSERT INTO "User" (first_name, last_name, password, role, phone, email, address, status, created_at, update_at) 
VALUES ('Admin', 'Super', '$2b$10$TOq/9h42mm.TF2jFMVcF8OSPkzvtM3SSVh.4hKFw1CAZ.PqESrZAi', 'SUPERADMIN', '998991234567', 'yeezyss13@gmail.com', 'Tashkent', 'active', NOW(), NOW())
ON CONFLICT (email) DO UPDATE SET 
  password = '$2b$10$TOq/9h42mm.TF2jFMVcF8OSPkzvtM3SSVh.4hKFw1CAZ.PqESrZAi',
  role = 'SUPERADMIN',
  update_at = NOW();
