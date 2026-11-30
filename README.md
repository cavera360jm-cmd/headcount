# Headcount & Simulador de Turnos — Arquitetura, Segurança (LGPD) e Guia de Evolução Microsoft Azure

Aplicação web interna desenvolvida para facilitar o planejamento diário de turnos, a distribuição de colaboradores nas máquinas (Termoformagem e Extrusão), o controle de faltas e a gestão das equipes em tempo real.

**Acesso ao sistema:**  
https://cavera360jm-cmd.github.io/headcount/

---

## 1. Como o Sistema Foi Desenvolvido e Onde Está Hospedado

O projeto foi desenvolvido para ser simples, leve, de fácil manutenção e sem custos de licenciamento na estrutura atual.

- **Desenvolvimento (Visual Studio Code):** Todo o sistema foi construído utilizando HTML, CSS e JavaScript puro (Vanilla JS), sem frameworks ou dependências externas.
- **Hospedagem do código e da interface (GitHub Pages):** O GitHub armazena os arquivos e o histórico de versões. O GitHub Pages disponibiliza a interface web gratuitamente por HTTPS. Ele hospeda somente os arquivos da aplicação, não sendo responsável pelo armazenamento dos dados operacionais.
- **Banco de dados e autenticação (Supabase Free):** O Supabase utiliza PostgreSQL para armazenar as informações, controlar os acessos e sincronizar as atualizações entre os usuários autorizados.

### IMPORTANTE — Dados fictícios no ambiente de testes

**Todos os dados atualmente armazenados no Supabase são EXCLUSIVAMENTE FICTÍCIOS.**

Por questões de segurança, privacidade e proteção das informações corporativas, foram utilizados nomes, sobrenomes, cargos, equipes e demais informações aleatórias, sem correspondência intencional com colaboradores reais da Ajover.

O ambiente atual deve ser considerado exclusivamente um ambiente de desenvolvimento e testes.

- Nenhum cadastro atualmente armazenado deve ser considerado uma fonte oficial de informações de RH.
- Os nomes e cargos não representam necessariamente a estrutura real da fábrica.
- Os registros não devem ser utilizados para decisões operacionais ou administrativas.
- Antes da implantação oficial, será necessária a substituição dos dados fictícios por informações autorizadas pela empresa, seguindo as diretrizes internas de segurança e LGPD.

---

## 2. Segurança e Conformidade com a LGPD

A aplicação foi estruturada considerando os princípios de minimização de dados e controle de acesso previstos na Lei nº 13.709/2018 (LGPD).

### Minimização de dados

O modelo de dados contempla apenas informações necessárias para o planejamento operacional, como:

- Nome do colaborador (atualmente fictício).
- Cargo e função.
- Equipe e setor.
- Status operacional.
- Datas de movimentação.
- Registros de faltas e prioridades das máquinas.

Não foram previstos CPF, RG, endereço residencial, telefone ou dados bancários.

### Separação entre interface e banco de dados

O GitHub Pages disponibiliza apenas os arquivos responsáveis pela interface e pelos cálculos. As informações cadastradas ficam no banco PostgreSQL do Supabase.

### Controle de acesso

A arquitetura atual contempla:

- Autenticação por e-mail corporativo `@ajover.com`.
- Cadastro de usuários controlado por administradores autorizados.
- Políticas de segurança no banco de dados utilizando Row Level Security (RLS).
- Validação do domínio corporativo por meio da função `public.is_ajover()`.
- Separação de permissões para leitura, inserção, atualização e exclusão.

**Observação:** A implementação dessas regras deve ser validada por meio de testes de segurança, incluindo tentativas de acesso não autorizado, manipulação de requisições e verificação das políticas RLS.

---

## 3. Alternativas de Hospedagem na Microsoft

Atualmente, a aplicação utiliza GitHub Pages e Supabase. Existem três alternativas principais para transferir a hospedagem da interface para o ambiente Microsoft.

| Tecnologia | Funcionamento | Aplicação no projeto |
|---|---|---|
| Azure Static Web Apps | Hospedagem de aplicações estáticas | Alternativa mais próxima da arquitetura atual |
| Azure App Service | Hospedagem de aplicações web gerenciadas | Permite evoluir futuramente para uma arquitetura com backend |
| SharePoint Online | Publicação de conteúdo no ambiente Microsoft 365 | Alternativa para disponibilização interna, dependendo das políticas de TI |

### Opção 1 — Azure Static Web Apps (Recomendada)

É a alternativa mais simples para migrar a aplicação atual.

- Hospedagem de HTML, CSS e JavaScript.
- HTTPS e domínio personalizado.
- Integração com GitHub.
- Possibilidade de autenticação integrada com Microsoft Entra ID.
- Possibilidade de adicionar APIs e funções serverless.

**Vantagem:** Não exige reconstruir o frontend.

### Opção 2 — Azure App Service

Serviço gerenciado da Microsoft para hospedar aplicações web.

- Hospedagem de aplicações web.
- Suporte a backend e APIs.
- Integração com Microsoft Entra ID.
- Domínio personalizado e HTTPS.
- Possibilidade de evolução para aplicações mais robustas.

**Vantagem:** Permite expandir o projeto para uma arquitetura corporativa com processamento no servidor.

### Opção 3 — SharePoint Online

Possibilidade de disponibilizar a aplicação dentro do ambiente Microsoft 365 da empresa.

- Integração com o ambiente corporativo.
- Controle de acesso por usuários e grupos Microsoft 365.
- Possibilidade de disponibilizar a aplicação por meio de uma página ou solução incorporada.

**Atenção:** O SharePoint Online não é um substituto direto do GitHub Pages para hospedar qualquer aplicação web. A implantação dependerá das políticas de TI e da compatibilidade da solução com os mecanismos de publicação do SharePoint.

---

## 4. Arquitetura Recomendada para o Ambiente Corporativo

Para uma futura implantação oficial, recomenda-se avaliar a seguinte arquitetura:

| Componente | Tecnologia proposta |
|---|---|
| Interface web | Azure Static Web Apps |
| Autenticação | Microsoft Entra ID |
| Banco de dados | Azure Database for PostgreSQL |
| Controle de acesso | Políticas de segurança no banco (RLS) |
| Domínio | headcount.ajover.com |
| Auditoria | Registro de usuário, data e alterações |
| Infraestrutura | Assinatura Azure corporativa Ajover |

### Benefícios esperados

- **Login corporativo único (SSO):** utilização da conta Microsoft 365 da Ajover.
- **Gestão centralizada:** administração de acessos pelo Microsoft Entra ID.
- **Revogação de acesso:** possibilidade de bloquear o acesso quando uma conta corporativa for desativada, considerando a validade dos tokens e as configurações de sessão.
- **Governança:** infraestrutura administrada pela equipe de TI.
- **Escalabilidade:** possibilidade de ampliar o sistema para outros setores e processos.

---

## 5. Parte Técnica — Referência para a Equipe de TI

### Tecnologias utilizadas atualmente

- Frontend: HTML5, CSS3 e JavaScript puro (Vanilla JS ES6+).
- Hospedagem: GitHub Pages com HTTPS.
- Banco de dados: Supabase Free Tier, baseado em PostgreSQL.
- Autenticação: Supabase Auth.
- Segurança: Row Level Security (RLS).
- Comunicação: Supabase JavaScript Client.

### Segurança no banco de dados

As tabelas utilizadas são:

- `colaboradores`
- `setores`
- `faltas`
- `config_sim`

A arquitetura contempla RLS e políticas de acesso para operações:

- SELECT
- INSERT
- UPDATE
- DELETE

As políticas utilizam a função `public.is_ajover()` para validar o domínio corporativo no JWT dos usuários autenticados.

O frontend utiliza exclusivamente a chave pública de cliente (Publishable Key). Chaves administrativas, como `service_role`, não devem ser disponibilizadas no código público.

### Roteiro de migração para Azure

1. Criar ou selecionar uma assinatura Azure corporativa autorizada.
2. Publicar os arquivos estáticos no Azure Static Web Apps.
3. Configurar o domínio `headcount.ajover.com` no DNS corporativo.
4. Configurar o Microsoft Entra ID para autenticação Single Tenant.
5. Provisionar uma instância Azure Database for PostgreSQL.
6. Exportar estrutura, políticas e dados autorizados do Supabase.
7. Migrar as informações para PostgreSQL no Azure.
8. Atualizar a configuração de conexão da aplicação.
9. Validar autenticação, permissões, políticas RLS e funcionamento em tempo real.
10. Realizar testes de segurança antes da liberação oficial.

**Importante:** A migração exige adequações na autenticação e na integração com o banco. Não basta apenas trocar o endereço de conexão do Supabase pelo endereço do PostgreSQL no Azure.

---

## 6. Estrutura dos Arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Estrutura visual do painel, abas de simulação e gestão de equipes. |
| `style.css` / `melhorias.css` | Identidade visual, estilos e responsividade. |
| `app.js` / `melhorias.js` | Cálculos de capacidade, distribuição nas máquinas e atualização da interface. |
| `nuvem.js` | Autenticação, comunicação com Supabase, leitura e gravação de dados e sincronização em tempo real. |

---

## 7. Próximas Evoluções

Possíveis melhorias para versões futuras:

- Histórico completo de alterações realizadas pelos usuários.
- Identificação de quem realizou cada movimentação.
- Registro automático de data e horário das alterações.
- Dashboard gerencial de disponibilidade de mão de obra.
- Histórico de faltas e movimentações por período.
- Controle de permissões por perfil de usuário.
- Integração com Power BI.
- Integração futura com sistemas corporativos.

---

## 8. Considerações Finais

O Headcount & Simulador de Turnos foi desenvolvido como uma solução para digitalizar e centralizar o planejamento de mão de obra da fábrica, reduzindo a dependência de planilhas e facilitando a tomada de decisão operacional.

A estrutura atual permite validar funcionalidades e arquitetura com baixo custo.

**O ambiente Supabase atualmente utilizado contém exclusivamente dados fictícios e deve ser tratado como ambiente de testes.**

Uma futura implantação corporativa deverá passar pela avaliação e aprovação da equipe de TI, incluindo segurança, governança, infraestrutura, autenticação e conformidade com a LGPD.
