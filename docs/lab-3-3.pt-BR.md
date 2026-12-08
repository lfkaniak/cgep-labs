[English (US)](lab-3-3.md) · **Português (Brasil)**

# Lab 3.3: Ensinando um computador a dizer não (políticas em Rego, GCP)

> Escrito com o método Feynman: explicar de forma simples e depois conferir onde a explicação simples falha.

## Em uma frase

Escrevi três regras que leem a planta de um sistema e apontam o que está inseguro, antes de qualquer coisa ser construída.

## A imagem do dia a dia

Um arquiteto entrega uma planta. Antes de a obra começar, um fiscal a lê com uma lista de verificação:

- Todo cofre tem uma **fechadura cuja chave é nossa**?
- Alguma **porta dá direto para a rua**?
- Todo cômodo tem sua **etiqueta**?

Aqui a planta é o plano do Terraform, a lista é um conjunto de políticas e o fiscal é um programa que responde em menos de um segundo e nunca se cansa.

## Por que isso importa

Uma regra escrita em um documento só funciona se alguém ler e lembrar. Uma regra escrita como programa roda do mesmo jeito todas as vezes, e a mensagem diz ao desenvolvedor o que corrigir.

## O que foi construído

| Em palavras simples | Regra | Controle (NIST SP 800-53) | Arquivo |
|---|---|---|---|
| Nossa própria chave tranca o conteúdo | Todo bucket usa chave de criptografia gerenciada pelo cliente | SC-28, proteção da informação armazenada | [`sc28_encryption.rego`](../policies/sc28_encryption.rego) |
| Nenhuma porta para a rua | Buckets não são públicos, e firewalls não abrem as portas 22 ou 3389 para todos | AC-3, imposição de controle de acesso | [`ac3_no_public.rego`](../policies/ac3_no_public.rego) |
| Tudo tem etiqueta | Os quatro rótulos obrigatórios estão presentes | CM-6, configurações definidas | [`cm6_required_tags.rego`](../policies/cm6_required_tags.rego) |

O ambiente de teste em [`terraform/primitives/policy-fixture/`](../terraform/primitives/policy-fixture/) tem um bucket correto, três com defeito e um firewall aberto. **Ele é apenas planejado, nunca criado.**

## Como funciona, passo a passo

```
Arquivos Terraform ──> terraform plan ──> plan.json ──> políticas ──> lista de violações (vazia = aprovado)
```

1. O Terraform grava o que **pretende** criar em um arquivo de dados (JSON).
2. Cada regra percorre esse arquivo. Em Rego, todas as linhas de uma regra precisam ser verdadeiras para ela disparar.
3. Ao disparar, ela acrescenta uma mensagem com o nome do recurso e o controle.
4. Os **testes** entregam a cada regra um exemplo bom e um ruim, para provar que ela fica calada no primeiro e avisa no segundo.

## Parte 1: o que o lab pede

| Exigência do lab | Resultado | Evidência |
|---|---|---|
| Três políticas, cada uma descrevendo seu controle | ✅ Feito | [`policies/`](../policies/) |
| Um teste que passa e um que falha para cada política | ✅ 8 de 8 testes passam | [`opa-test-results.json`](../evidence/lab-3-3/opa-test-results.json) |
| Os 4 problemas plantados no ambiente de teste são apontados | ✅ Os 4, e o bucket correto não gera aviso | [`deny-results.txt`](../evidence/lab-3-3/deny-results.txt) |
| Passo 8: corrigir o ambiente e todas as listas esvaziam | ✅ Com um passo que o guia não menciona | [`step8-fixed.txt`](../evidence/lab-3-3/step8-fixed.txt) |
| Lista das políticas com controle, severidade e correção | ✅ Feito | [`policies/README.md`](../policies/README.md) |

Executado em 08/12/2026.

**Sobre o passo 8.** O guia manda corrigir os três buckets e diz que então todas as listas voltam vazias. Na minha execução o firewall aberto continuou apontado, como deve ser. As três listas só esvaziaram depois que também restringi a origem do firewall (para `35.235.240.0/20`). Remover a regra também resolveria. O ambiente de teste do repositório mantém os defeitos de propósito, porque é ele que demonstra a detecção.

**Como executei.** O plano foi gerado sem um projeto real no Google Cloud: um nome de projeto fictício e um token de acesso falso, o que basta porque nada é lido nem criado na nuvem. Um plano real contra um ambiente existente poderia ser diferente.

## Parte 2: pontos de atenção adicionais (extra, além do lab)

O lab **não** pede isto. Acrescentei para aprender onde as regras param. Passar na verificação significa "minhas regras não acharam nada", e não "isto está seguro".

| Área | O que acontece | Exemplos |
|---|---|---|
| 🔴 Firewall | Aberturas inseguras passam | faixa de portas `20-25`; todas as portas TCP; protocolo `all`; IPv6 `::/0`; o mundo dividido em duas metades; `direction` omitido (o padrão é entrada); firewall dentro de módulo; regra de política de firewall de rede |
| 🔴 Módulos | Recursos dois módulos abaixo são invisíveis às três regras | bucket sem criptografia, público ou sem rótulos |
| 🔴 Outros caminhos | Acesso concedido fora das configurações do bucket não é examinado | uma permissão que entrega o bucket a `allUsers` |
| 🟠 Verificação rasa | A presença é conferida, o conteúdo não | qualquer texto como nome de chave; rótulos vazios; tipos de recurso não listados, como tópicos Pub/Sub |
| 🟠 Aprovação silenciosa | Um arquivo que não é um plano não gera achado | uma entrada vazia `{}` passa nas três |
| 🟡 Falsos alarmes | Configurações aceitáveis são apontadas | uma regra de firewall desativada; rótulos aplicados pelo `default_labels` do provedor |
| 🟡 Testes | Os testes não protegem tudo | retirar a verificação de módulo do SC-28 continua dando 8 de 8 |

**Como isso foi conferido.** [`scripts/probe-lab-3-3.ts`](../scripts/probe-lab-3-3.ts) entrega às regras entradas montadas à mão; a saída está em [`gap-probes.txt`](../evidence/lab-3-3/gap-probes.txt). Os casos do `direction` omitido e do `default_labels` também foram confirmados com planos reais do Terraform. O caso da retirada do teste foi executado em uma cópia temporária. O comportamento da nuvem em si não foi testado: por exemplo, a prevenção de acesso público no bucket pode ainda bloquear uma permissão pública. A lista **não é exaustiva**.

As políticas são mantidas exatamente como o lab as fornece.

## Glossário

| Termo | Significado |
|---|---|
| Política como código | Escrever uma regra como um programa que verifica automaticamente |
| Open Policy Agent (OPA) | O motor que executa as regras |
| Rego | A linguagem em que as regras são escritas |
| Plano do Terraform | A lista de mudanças que o Terraform faria, antes de fazê-las |
| Fixture | Um exemplo montado de propósito para testar algo |
| Portas 22 e 3389 | As portas usuais de administração remota de máquinas Linux e Windows |
| Google Cloud Platform (GCP) | O serviço de nuvem do Google |

## Experimente

```bash
opa test -v policies/

cd terraform/primitives/policy-fixture
terraform init
GOOGLE_OAUTH_ACCESS_TOKEN=placeholder terraform plan -out=tfplan -var=gcp_project=cgep-lab-placeholder
terraform show -json tfplan > plan.json
cd ../../..

opa eval -d policies -i terraform/primitives/policy-fixture/plan.json data.compliance.ac3.deny --format=pretty
```
