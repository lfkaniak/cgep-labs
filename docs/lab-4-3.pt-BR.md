[English (US)](lab-4-3.md) · **Português (Brasil)**

# Lab 4.3: O porteiro se muda para o GitHub (esteira de evidências)

> Escrito com o método Feynman: explicar de forma simples e depois conferir onde a explicação simples falha.

## Em uma frase

A verificação de segurança que rodava no meu computador agora roda sozinha no GitHub a cada mudança proposta, bloqueia a insegura e guarda o registro de cada execução.

## A imagem do dia a dia

Uma regra que cada um confere em casa depende de boa vontade. Coloque um porteiro na única entrada e todos passam por ele, que anota quem veio, o que trazia e o que decidiu.

Para o porteiro olhar dentro do prédio, ele precisa de um crachá. Deixar uma cópia da chave mestra na gaveta seria perigoso. Em vez disso, ele recebe um **crachá de visitante que expira**, e só depois de provar que é mesmo o porteiro **deste** prédio. Nesta versão, o crachá **não abre porta nenhuma**: apenas prova quem ele é.

## Por que isso importa

Uma verificação que as pessoas podem pular é um conselho. Uma que roda em toda mudança, bloqueia a entrada e deixa registro é um controle, e o registro está pronto quando o auditor pedir.

## O que foi construído

| Em palavras simples | Peça técnica | Arquivo |
|---|---|---|
| O porteiro | Fluxo do GitHub Actions | [`grc-gate.yml`](../.github/workflows/grc-gate.yml) |
| O balcão de crachás | Provedor OpenID Connect (OIDC) e uma role na AWS | [`oidc-trust/main.tf`](../terraform/primitives/oidc-trust/main.tf) |
| Uma exceção aceita e registrada | Uma checagem do scanner excluída até o lab de chaves | [`config.yml`](../terraform/primitives/compliant-s3/.tfsec/config.yml) |

## Como funciona, passo a passo

```
Pull request ──> GitHub prova sua identidade à AWS ──> terraform plan ──> portão de políticas + scanner ──> arquivo de evidência + comentário
```

1. Alguém propõe uma mudança (um pull request).
2. O GitHub obtém credenciais temporárias da AWS. Nenhuma senha ou chave fica armazenada.
3. O Terraform planeja o que seria criado. Nada é criado.
4. As regras do [Lab 3.4](lab-3-4.pt-BR.md) e o scanner `tfsec` conferem o plano e o código.
5. Os resultados são salvos como evidência, mesmo quando a verificação reprova.
6. Se uma verificação reprovar, a mudança não pode entrar pelo caminho normal.

## Parte 1: o que o lab pede

| Exigência do lab | Resultado | Evidência |
|---|---|---|
| Terraform que cria o provedor de identidade e a role | ✅ 2 recursos | [`oidc-trust/`](../terraform/primitives/oidc-trust/) |
| O fluxo versionado | ✅ Feito | [`grc-gate.yml`](../.github/workflows/grc-gate.yml) |
| Exceção do scanner com o motivo | ✅ Feito | [`config.yml`](../terraform/primitives/compliant-s3/.tfsec/config.yml) |
| A identificação da role guardada no repositório | ✅ Como segredo | configurações do repositório |
| Um pull request aprovado | ✅ [PR #1](https://github.com/lfkaniak/cgep-labs/pull/1), incorporado | [`runs.txt`](../evidence/lab-4-3/runs.txt) |
| Um pull request reprovado | ✅ [PR #2](https://github.com/lfkaniak/cgep-labs/pull/2), bloqueado por AC-3 e fechado | [`red-conftest-results.json`](../evidence/lab-4-3/red-conftest-results.json) |
| Evidência anexada a cada execução | ✅ Plano, resultado das políticas e relatório do scanner | [`evidence/lab-4-3/`](../evidence/lab-4-3/) |

Executado em 08/12/2026.

### Onde me afastei do guia, e por quê

| Guia | Aqui | Motivo |
|---|---|---|
| Role com `ReadOnlyAccess` | **Nenhuma política de permissão** | A esteira só planeja a partir de um estado vazio, e a execução aprovada mostra que não precisa de nenhuma |
| Confiança com curingas, qualquer branch | Exatamente dois sujeitos (pull requests e `main`), com os identificadores permanentes do repositório | Porta menor; um nome reaproveitado não confere |
| ARN da role como variável visível | Segredo, com o número da conta mascarado | Este repositório é público |
| Ações fixadas por etiqueta de versão | Fixadas por commit, ferramentas conferidas por checksum | Protege contra um download alterado |
| Ação de comentário de terceiros | Ferramenta de linha de comando do próprio GitHub | Uma dependência externa a menos |
| Região `us-east-1` e versões antigas | `us-east-2`, Terraform 1.16.5, Conftest 0.71.0 | Restrição da conta; mesmas versões da evidência local |

Também acrescentei: a `main` agora exige que a verificação passe, e fluxos de colaboradores externos precisam de aprovação.

## Parte 2: pontos de atenção adicionais (extra, além do lab)

| Área | O que acontece | Como sei |
|---|---|---|
| 🔴 O julgado escreve a lei | Um pull request pode mudar as regras, as exceções ou o fluxo que o julgam | O fluxo lê tudo da mudança proposta; não testado com um pull request hostil |
| 🔴 Visão estreita | Só `compliant-s3` é verificado. O PR #1 criou uma role na AWS e nenhuma regra a examinou | A pasta de trabalho do fluxo |
| 🟠 Atalho do dono | O dono do repositório ainda pode enviar direto para a `main` sem a verificação | Proteção configurada com `enforce_admins=false`, de propósito |
| 🟠 Pontos cegos herdados | Tudo o que está no [Lab 3.4](lab-3-4.pt-BR.md) vale aqui também | As mesmas regras |
| 🟡 A evidência expira | Os artefatos somem após 90 dias e não são assinados | Configuração do fluxo; o Lab 4.4 trata de assinatura e guarda |
| 🟡 O que fica público | Os logs mostram o identificador interno da role. O número da conta não apareceu nos logs nem nos artefatos destas duas execuções | Busca nas duas execuções |

O provedor de identidade e a role **permanecem** na conta AWS. Para removê-los: `terraform destroy` em `terraform/primitives/oidc-trust/`, usando o arquivo de estado local, que nunca é publicado.

## Glossário

| Termo | Significado |
|---|---|
| Pull request | Uma mudança proposta que pode ser revisada antes de entrar |
| Merge | Aceitar a mudança na versão principal |
| GitHub Actions | Serviço do GitHub que executa passos automatizados |
| OpenID Connect (OIDC) | Padrão para um serviço provar sua identidade a outro |
| Role | Uma identidade na AWS que pode ser assumida temporariamente |
| Segredo | Um valor guardado pelo GitHub e ocultado nos logs |
| ARN (Amazon Resource Name) | O endereço completo de um item na AWS, que inclui o número da conta |
| `tfsec` | Scanner que procura configurações arriscadas no código Terraform |
| Proteção de branch | Regras sobre o que pode entrar em um ramo do código |

## Experimente

Abra um pull request contra a `main` alterando `terraform/primitives/compliant-s3/` e acompanhe a execução **grc-gate** na aba Actions.
