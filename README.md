[README.md](https://github.com/user-attachments/files/35984026/README.md)
# Sistema de gestão · Nathália Limberger Arquitetura

Site estático (um `index.html`) com login e banco no Supabase, hospedado no Netlify.

Arquivos:
- `index.html`: o sistema inteiro + tela de login
- `config.js`: URL e chave pública do Supabase (você edita)
- `supabase/schema.sql`: estrutura e regras de acesso do banco (você cola no Supabase)
- `netlify.toml`: configuração do Netlify
- `vendor/supabase.js`: biblioteca do Supabase

Passo a passo completo: veja a conversa com o Claude. Resumo:
1. Supabase: SQL Editor > cole `supabase/schema.sql` > Run.
2. Supabase: Authentication > Users > Add user (crie a SUA conta primeiro, marque "Auto Confirm User").
3. Supabase: Project Settings > API: copie a URL e a chave pública para `config.js`.
4. GitHub: novo repositório PRIVADO, envie estes arquivos.
5. Netlify: Add new site > Import from Git > escolha o repositório (sem comando de build, diretório de publicação ".").
6. Abra o site, entre com seu e-mail e senha, vá em Configurações > Armazenamento > Restaurar backup.
