[English (US)](lab-3-4.md) · **Português (Brasil)**

# Lab 3.4: A mesma regra, outra nuvem, e um portão que diz pare (AWS)

> Escrito com o método Feynman: explicar de forma simples e depois conferir onde a explicação simples falha.

## Em uma frase

Traduzi as três regras de segurança para a nuvem da Amazon e montei um portão que barra a mudança quando uma delas é violada.

## A imagem do dia a dia

Uma lei de trânsito diz "não avance o sinal vermelho". A lei é a mesma em todo país, mas um guarda que só conhece o formato dos semáforos do **seu** país não vai ver nada de errado no exterior, e vai liberar todo mundo.

É o que acontece primeiro neste lab: as regras do Google olham uma planta da Amazon, não reconhecem nada e **aprovam**. Então cada regra ganha uma versão para a Amazon, com o mesmo número de controle, e um portão na entrada passa a usá-las.

## Por que isso importa

"Aprovado" pode significar duas coisas bem diferentes: "conferido e correto" ou "não conferiu nada". Uma equipe que não distingue as duas acredita estar protegida quando não está.

## O que foi construído

| Em palavras simples | Regra na AWS | Controle (NIST SP 800-53) | Arquivo |
|---|---|---|---|
| O conteúdo é embaralhado | Todo bucket tem uma configuração de criptografia ligada a ele | SC-28, proteção da informação armazenada | [`sc28_encryption_aws.rego`](../policies/sc28_encryption_aws.rego) |
| O público fica de fora | Todo bucket tem bloqueio de acesso público com as quatro opções ligadas | AC-3, imposição de controle de acesso | [`ac3_no_public_aws.rego`](../policies/ac3_no_public_aws.rego) |
| Tudo tem etiqueta | As quatro tags obrigatórias estão presentes | CM-6, configurações definidas | [`cm6_required_tags_aws.rego`](../policies/cm6_required_tags_aws.rego) |
| O porteiro | Um script que roda as três e reprova se qualquer uma reprovar | | [`policy-gate.sh`](../scripts/policy-gate.sh) |

## Como funciona, passo a passo

```
Código Terraform ──> plano salvo ──> plan.json ──> Conftest roda as regras ──> PASS (código 0) ou FAIL (código 1)
```

1. O Terraform descreve o que **criaria**. Nada é criado.
2. O portão transforma esse plano em um arquivo de dados.
3. O Conftest roda cada regra da Amazon contra ele e salva os resultados.
4. Se alguma regra apontar problema, o script termina com código de erro. Em uma esteira automatizada, é isso que bloqueia a mudança.

## Parte 1: o que o lab pede

| Exigência do lab | Resultado | Evidência |
|---|---|---|
| Mostrar que as regras do Google não conferem nada em um plano da Amazon | ✅ Todas passam sem olhar nenhum recurso da Amazon | [`gcp-rules-on-aws-plan.txt`](../evidence/lab-3-4/gcp-rules-on-aws-plan.txt) |
| Versões Google e Amazon dos três controles | ✅ Seis arquivos, três números de controle | [`policies/`](../policies/) |
| Script do portão, versionado e executável | ✅ Feito | [`policy-gate.sh`](../scripts/policy-gate.sh) |
| O plano seguro passa (código de saída 0) | ✅ Nenhum achado | [`conftest-pass.json`](../evidence/lab-3-4/conftest-pass.json) |
| Uma cópia quebrada reprova (código 1) com achado de SC-28 | ✅ Um achado, com o nome do bucket e a correção | [`conftest-fail.json`](../evidence/lab-3-4/conftest-fail.json) |
| A lista de políticas diz qual arquivo é de qual nuvem | ✅ Feito | [`policies/README.md`](../policies/README.md) |

Executado em 08/12/2026. O plano usou o código do [Lab 2.3](lab-2-3.pt-BR.md). A cópia quebrada foi feita em uma pasta temporária; no resultado salvo, o caminho dessa pasta foi trocado por `<temporary-broken-copy>`.

## Parte 2: pontos de atenção adicionais (extra, além do lab)

O lab **não** pede isto. Acrescentei para aprender quando o portão responde pelo motivo errado.

| Área | O que acontece | Exemplos |
|---|---|---|
| 🔴 Aprovação silenciosa | O portão aprova sem ter conferido | um plano sem recursos; as regras da Amazon ausentes da pasta; código que ficou inseguro depois de o plano ser salvo |
| 🔴 Módulos | Um bucket totalmente desprotegido dentro de um módulo passa | as regras de criptografia e de acesso público só olham o nível principal |
| 🔴 Recursos repetidos | Com `count`, um bucket criptografado basta para o SC-28 aceitar os dois | dois buckets, só o primeiro protegido |
| 🟠 Verificação rasa | A presença é conferida, o conteúdo não | as quatro tags com texto vazio; tipos de recurso não listados, como filas de mensagens |
| 🟡 Falsos alarmes | Configurações corretas são barradas | dois buckets com `count`, ambos protegidos, são apontados pelo AC-3 |
| 🟡 Mensagem enganosa | O achado aponta a coisa errada | com duas tags vazias, ele diz que faltam as duas que estão corretas |
| 🟡 Evidência | Cada execução apaga o resultado anterior | a pasta de saída é fixa dentro do script |

**Como isso foi conferido.** [`scripts/probe-lab-3-4.ts`](../scripts/probe-lab-3-4.ts) monta exemplos pequenos, cria planos reais do Terraform com credenciais fictícias e roda o portão. A saída está em [`gap-probes.txt`](../evidence/lab-3-4/gap-probes.txt). A sobrescrita dos resultados vem da leitura do script. Nenhum recurso foi criado, então a reação da própria AWS não foi testada. A lista **não é exaustiva**.

As regras e o portão são mantidos exatamente como o lab os fornece.

## Glossário

| Termo | Significado |
|---|---|
| Amazon Web Services (AWS) | O serviço de nuvem da Amazon |
| Google Cloud Platform (GCP) | O serviço de nuvem do Google |
| Política como código | Escrever uma regra como um programa que verifica automaticamente |
| Conftest | Ferramenta que roda regras Rego contra arquivos de dados e devolve aprovado ou reprovado |
| Portão | Etapa que interrompe o processo quando uma verificação falha |
| Código de saída | O número que um programa devolve: 0 significa sucesso |
| Falhar fechado | Na dúvida, bloquear. O oposto é falhar aberto |
| Módulo | Um pacote reutilizável de código Terraform |
| `count` | Instrução do Terraform para criar várias cópias do mesmo recurso |

## Experimente

```bash
# precisa de credenciais AWS; não cria nada
cd terraform/primitives/compliant-s3
terraform init
terraform plan -out=tfplan -var=project_name=cgep-lab -var=environment=dev
cd ../../..
bash scripts/policy-gate.sh --workspace terraform/primitives/compliant-s3

# as verificações extras, sem precisar de conta AWS
bun scripts/probe-lab-3-4.ts
```

O portão regrava `evidence/lab-3-4/conftest-results.json` a cada execução.
