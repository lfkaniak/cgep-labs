[English (US)](lab-6-1.md) · **Português (Brasil)**

# Lab 6.1: O manual que um computador sabe ler (OSCAL)

> Escrito com o método Feynman: explicar de forma simples e depois conferir onde a explicação simples falha.

## Em uma frase

Os controles de segurança que o projeto cumpre agora estão escritos em um formato que um programa consegue ler e conferir, e cada afirmação aponta para a prova correspondente.

## A imagem do dia a dia

Pense em uma obra:

- O **código de obras** da cidade lista todas as regras possíveis (o *catálogo*).
- A **lista do seu projeto** escolhe só as regras que valem para ele (o *perfil*).
- A **ficha técnica** diz como cada peça cumpre cada regra (a *definição de componente*).
- Os **recibos grampeados** na ficha provam o que ela afirma (os *links de evidência*).

Um fiscal começa no código de obras, segue até a ficha e chega ao recibo, sem precisar ligar para ninguém.

## Por que isso importa

Documentação normalmente é um texto que alguém lê e confia. Aqui cada linha é verificável: dá para perguntar a um programa se o link existe e se a prova corresponde ao que foi afirmado.

## O que foi construído

| Em palavras simples | Peça técnica | Arquivo |
|---|---|---|
| A ficha técnica | Definição de componente do módulo `compliant-s3` | [`compliant-s3.json`](../oscal/components/compliant-s3.json) |
| A lista do projeto | Perfil com quatro controles | [`cge-p-minimum.json`](../oscal/profiles/cge-p-minimum.json) |
| O conferente de recibos | Script que testa cada link e o hash | [`check-oscal-evidence.ts`](../scripts/check-oscal-evidence.ts) |

Os quatro controles da NIST SP 800-53 e o recurso do Terraform que cumpre cada um:

| Controle | O que garante | Recurso |
|---|---|---|
| `sc-28` | Dados criptografados em repouso | `aws_s3_bucket_server_side_encryption_configuration.primary` |
| `ac-3` | Acesso público bloqueado | `aws_s3_bucket_public_access_block.primary` |
| `au-3` | Registro do que foi acessado | `aws_s3_bucket_logging.primary` |
| `cm-6` | Etiquetas obrigatórias | `aws_s3_bucket.primary` (etiquetas padrão do provedor) |

## Como funciona

```
Catálogo da NIST ──> Perfil (4 controles) ──> Perfil resolvido (com o texto completo)
Componente ──> requisito ──> link ──> execução assinada ──> registro público (Rekor)
```

## Parte 1: o que o lab pede

| Exigência do lab | Resultado | Evidência |
|---|---|---|
| `trestle validate` devolve `VALID` para o componente e para o perfil | ✅ Os dois | [`trestle-validate.txt`](../evidence/lab-6-1/trestle-validate.txt) |
| `profile-resolve` produz o perfil resolvido | ✅ Quatro controles com o texto completo; o catálogo resolvido também é `VALID` | Mesmo arquivo |
| Um link de evidência aponta para um objeto assinado real **no cofre** | ⚠️ **Parcial.** O cofre foi destruído no mesmo dia, como previsto. Os links apontam para itens públicos e o pacote foi verificado fora do cofre | [`evidence-links-check.txt`](../evidence/lab-6-1/evidence-links-check.txt), [`traversal.txt`](../evidence/lab-6-1/traversal.txt) |
| Arquivos copiados para `oscal/` e um README dizendo onde está a evidência | ✅ Feito | [`oscal/README.md`](../oscal/README.md) |

Executado em 09/12/2026 com o `trestle` 5.2.2.

### Onde me afastei do guia, e por quê

| Guia | Aqui | Motivo |
|---|---|---|
| Link de evidência `s3://` para o cofre | Links públicos: a execução, o recibo e o registro Rekor | Quem audita não tem credenciais da AWS, e o cofre não existe mais |
| Um hash só no texto | Cada requisito traz `evidence-sha256` | Liga a afirmação a um pacote específico |
| Catálogo da NIST pela ramificação `main` | Fixado na versão `v1.5.0` | O próprio guia recomenda fixar |
| UUIDs gerados com Python | `crypto.randomUUID()` no Bun | Versão 4, sem escrever Python |
| `pip install compliance-trestle` | Ambiente isolado, com o hash do pacote conferido | Ferramenta de terceiros, instalada sem `sudo` |
| Papel `provider` sem declarar | Declarado nos metadados | O papel citado precisa existir |
| Nada que confira os links | Script novo, testado contra dados errados | O guia admite que o OSCAL não confere links |

## Parte 2: pontos de atenção adicionais (extra, além do lab)

| Área | O que acontece | Como sei |
|---|---|---|
| 🔴 **O capstone pede um cofre vivo** | O enunciado exige links que "resolvem para objetos assinados reais no seu cofre". Com o cofre destruído, esse requisito só se cumpre se um novo cofre existir na hora da correção | [Enunciado do capstone](https://github.com/GRCEngClub/cgep-labs/blob/main/guides/07_01_capstone_brief.md) |
| 🟠 **A prova é um plano, não a infraestrutura criada** | O pacote assinado contém o plano do Terraform: o que *seria* criado. Ele não prova que o bucket existe com essas configurações. Como fechar essa lacuna está na seção extra abaixo | Conteúdo do pacote |
| 🟠 O link `s3://` do guia não serve a um terceiro | Abrir exige credenciais, o que contradiz a ideia de auditar sem entrar em nenhum console | Leitura do guia |
| 🟠 A validação não conferiu a versão | Esperava um conflito de versões e **não houve**: o `trestle` 5.2.2 aceitou `oscal-version 1.1.3` e resolveu catálogos `1.1.3`, `1.2.2` e `1.2.3`. `VALID` não prova coerência de versão | Teste em área descartável |
| 🟠 O mapeamento do `au-3` é uma escolha | O registro de acesso do S3 grava o conteúdo dos eventos de acesso, mas é um mapeamento interpretativo | Leitura do controle |
| 🟡 Instalação com verificação parcial | Só o hash do pacote principal foi conferido; as outras 38 dependências vieram do PyPI sem fixar hash | Lista congelada local |
| 🟡 O perfil resolvido não foi publicado | Ele é gerado, validado e descartado | |

### Extra: como provar também a infraestrutura criada (não feito aqui)

> É uma ideia que surgiu ao escrever esta página. É **extra**: o lab não pede isso e **não foi construído**. É uma proposta para o capstone.

O pacote assinado prova a intenção. Provar o que existe pede mais uma camada, e as peças são baratas:

| Camada | O que prova | Como |
|---|---|---|
| Plano (hoje) | O que o código pretendia criar | `plan.json` assinado |
| Aplicação | Que a criação aconteceu | `apply` no merge, que o capstone já pede |
| Estado observado | Como cada recurso está de fato | Consultas somente leitura à nuvem depois do `apply`, como `get-bucket-encryption`, assinadas no mesmo pacote |
| Vigilância | Que continua assim | `terraform plan` agendado (código de saída 2 indica deriva) e regras do AWS Config |

O que faz funcionar:

- **Um commit nos dois.** O pacote registra o mesmo commit para o plano e para o estado observado; sem isso nada mostra que o estado veio daquele plano.
- **Dois links por requisito.** Um para o que o código dizia, outro para o que a conta mostrava.
- **Acesso só de leitura.** O papel do pipeline hoje não tem permissões; precisaria de leitura nesses recursos e nada além.
- **Um instante, não uma garantia.** A foto prova um momento. Alterações manuais depois só aparecem na vigilância. O Lab 5.2 observou configurações aplicadas no mesmo espírito: por exemplo, o Security Hub apontou o bloqueio público de S3 da conta como desligado.

## Palavras usadas

| Palavra | Significado |
|---|---|
| OSCAL | Formato da NIST para descrever controles de forma legível por máquina |
| Catálogo | A biblioteca de controles, aqui a NIST SP 800-53 Rev 5 |
| Perfil | A seleção de controles que o projeto assume |
| Definição de componente | Como uma peça de software cumpre cada controle |
| `trestle` | Ferramenta open source da NIST para escrever e validar OSCAL |
| Rekor | Registro público onde cada assinatura é gravada com a hora |

## Experimente

```bash
bun scripts/check-oscal-evidence.ts oscal/components/compliant-s3.json
```
