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

## Como sabemos que funciona

Executado em 08/12/2026.

| Verificação | Resultado | Arquivo |
|---|---|---|
| Testes das regras | 8 de 8 passam | [`opa-test-results.json`](../evidence/lab-3-3/opa-test-results.json) |
| Regras contra o ambiente de teste | Os 4 problemas plantados são apontados, o bucket correto não gera aviso | [`deny-results.txt`](../evidence/lab-3-3/deny-results.txt) |
| Busca por pontos cegos | O caso básico é pego, 4 variações passam | [`gap-probes.txt`](../evidence/lab-3-3/gap-probes.txt) |

## Onde a explicação simples falha

Esta é a seção mais importante. Passar na verificação significa "minhas regras não acharam nada", e não "isto está seguro".

**A regra de firewall deixa passar estes casos perigosos** (cada um foi testado):

- uma **faixa** de portas que inclui a 22, como `20-25`;
- uma regra que abre **todas as portas TCP** sem listar nenhuma;
- o mundo inteiro escrito em **IPv6** (`::/0`);
- um firewall aberto criado **dentro de um módulo**.

Além disso:

- A regra de rótulos só olha buckets, máquinas virtuais e discos.
- A regra de criptografia confere se o bloco de criptografia existe, e não qual chave vai parar nele. No momento do plano a chave muitas vezes ainda não é conhecida.
- O guia do lab diz que corrigir os buckets esvazia todas as listas. Na minha execução, corrigir os três buckets zerou SC-28 e CM-6, mas o firewall aberto continuou apontado, como deve ser.
- O plano foi gerado **sem um projeto real no Google Cloud**: um nome de projeto fictício e um token de acesso falso, o que basta porque nada é lido nem criado na nuvem. Um plano real contra um ambiente existente poderia ser diferente.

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
