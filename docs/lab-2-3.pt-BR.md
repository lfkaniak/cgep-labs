[English (US)](lab-2-3.md) · **Português (Brasil)**

# Lab 2.3: Um cofre de arquivos seguro desde o primeiro dia (AWS S3)

> Escrito com o método Feynman: explicar de forma simples e depois conferir onde a explicação simples falha.

## Em uma frase

Descrevi em um arquivo de texto uma área segura de armazenamento na nuvem, e uma ferramenta a construiu exatamente assim, com as proteções já ligadas.

## A imagem do dia a dia

Pense em alugar um depósito. Um aluguel descuidado entrega uma sala vazia e espera que você lembre de colocar a fechadura. Este lab escreve o pedido de forma que todo depósito já chegue com:

- **fechadura no conteúdo** (criptografia),
- **janelas muradas**, para ninguém de fora olhar (acesso público bloqueado),
- **livro de visitas** guardado em um segundo depósito (registro de acesso),
- **versões antigas preservadas** quando algo é sobrescrito (versionamento),
- **etiquetas** dizendo de quem é e para que serve (tags).

O pedido é código. Qualquer pessoa pode ler, revisar e pedir o mesmo depósito de novo.

## Por que isso importa

Muitos vazamentos na nuvem começam com uma configuração de armazenamento que alguém esqueceu. Quando as configurações estão no código, elas não dependem de memória, e um revisor pode conferi-las antes de qualquer coisa existir.

## O que foi construído

O código está em [`terraform/primitives/compliant-s3/`](../terraform/primitives/compliant-s3/). Ele cria 11 recursos.

| Em palavras simples | Configuração técnica | Controle (NIST SP 800-53) |
|---|---|---|
| O conteúdo é embaralhado no disco | Criptografia no servidor, AES-256, nos dois buckets | SC-28, proteção da informação armazenada |
| Ninguém da internet pública entra | Bloqueio de acesso público com as quatro opções, nos dois buckets | AC-3, imposição de controle de acesso |
| As visitas ficam anotadas | Registro de acesso do bucket principal para um bucket de logs | AU-3 e AU-6, registros de auditoria e sua revisão |
| Arquivos sobrescritos podem ser recuperados | Versionamento no bucket principal | CM-6, configurações definidas |
| Cada item diz o que é | Tags padrão: Project, Environment, ManagedBy, ComplianceScope | CM-6, configurações definidas |

## Como funciona, passo a passo

1. **Escrever** o resultado desejado em arquivos do Terraform, uma ferramenta que transforma descrições em texto em recursos reais na nuvem.
2. **Pré-visualizar** com `terraform plan`, que lista o que seria criado, antes de criar.
3. **Criar** com `terraform apply`.
4. **Conferir** as configurações reais perguntando diretamente à AWS.
5. **Guardar a prova** do plano e do estado final.
6. **Remover** tudo com `terraform destroy`, para nada ficar ligado.

## Como sabemos que funciona

- [`evidence/lab-2-3/plan.json`](../evidence/lab-2-3/plan.json): o que o Terraform disse que criaria.
- [`evidence/lab-2-3/state.json`](../evidence/lab-2-3/state.json): o que o Terraform registrou depois de criar.
- Os cinco controles também foram conferidos na AWS pela linha de comando antes de os recursos serem removidos.

## Onde a explicação simples falha

- As conferências feitas diretamente na AWS não foram salvas em arquivo. A prova guardada é o registro do próprio Terraform.
- O registro de acesso foi ligado, mas a chegada de entradas reais não foi conferida.
- O versionamento está só no bucket principal, não no de logs.
- O AES-256 aqui usa chaves gerenciadas pela AWS. Chaves gerenciadas pelo cliente ficam para uma etapa posterior.
- O guia do lab usa a região `us-east-1`. Esta conta só permite `us-east-2`, e foi lá que rodou.

## Glossário

| Termo | Significado |
|---|---|
| Amazon Web Services (AWS) | Provedor de nuvem: computadores e armazenamento alugados pela internet |
| Simple Storage Service (S3) | O serviço de armazenamento de arquivos da AWS |
| Bucket | Um recipiente de armazenamento no S3 |
| Criptografia | Embaralhar dados para que só quem tem a chave consiga ler |
| Controle | Uma regra de segurança que a organização se compromete a seguir |
| NIST SP 800-53 | Catálogo público de controles de segurança do National Institute of Standards and Technology, dos Estados Unidos |
| Infraestrutura como código | Descrever servidores e armazenamento em arquivos de texto, em vez de clicar em telas |

## Experimente

```bash
cd terraform/primitives/compliant-s3
terraform init
terraform plan -out=tfplan -var=project_name=cgep-lab -var=environment=dev
terraform apply tfplan
# ao terminar: esvazie os buckets e depois
terraform destroy -var=project_name=cgep-lab -var=environment=dev
```
