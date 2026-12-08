[English (US)](lab-2-5.md) · **Português (Brasil)**

# Lab 2.5: Uma prova difícil de apagar (AWS)

> Escrito com o método Feynman: explicar de forma simples e depois conferir onde a explicação simples falha.

## Em uma frase

Empacotei a prova de como um sistema foi construído em um arquivo, tranquei em um cofre, tentei apagar, e a nuvem disse não.

## A imagem do dia a dia

Uma foto de uma porta trancada diz "um dia eu a vi trancada". Um auditor quer mais.

Imagine que você:

1. coloca a planta do prédio, o laudo de vistoria e a data em um **envelope**,
2. anota em uma lista, dentro dele, a **impressão digital** de cada página, de modo que uma página alterada deixa de conferir,
3. guarda o envelope em um **cofre com trava de tempo**, que não deixa retirá-lo antes da data marcada,
4. fica com o **recibo** que identifica exatamente aquele envelope.

O envelope é o pacote de evidência. O cofre é o cofre de evidências.

## Por que isso importa

Meses depois de uma mudança, alguém pergunta: "Estava mesmo configurado com segurança naquela época?" Uma boa resposta precisa de três coisas:

- **Integridade:** a prova não mudou.
- **Autoria:** dá para saber de onde ela veio.
- **Reprodutibilidade:** outra pessoa pode repetir os passos e comparar.

## O que foi construído

- [`terraform/primitives/evidence-vault/`](../terraform/primitives/evidence-vault/): o cofre (7 recursos).
- [`scripts/capture-evidence.sh`](../scripts/capture-evidence.sh): o script que empacota e envia a evidência.

O que está sendo documentado é o armazenamento do [Lab 2.3](lab-2-3.pt-BR.md), recriado para esta execução.

| Em palavras simples | Configuração técnica | Controle (NIST SP 800-53, mapeamento meu) |
|---|---|---|
| O cofre tem trava de tempo | S3 Object Lock, modo GOVERNANCE, 1 dia | AU-9, proteção da informação de auditoria |
| A prova é guardada por um prazo | Regra de retenção padrão | AU-11, retenção de registros de auditoria |
| Páginas alteradas são percebidas | Hash SHA-256 de cada arquivo em `manifest.json` | SI-7, integridade da informação |
| O conteúdo é embaralhado no disco | Criptografia no servidor com AES-256 | SC-28, proteção da informação armazenada |
| O público não consegue olhar | Bloqueio de acesso público, quatro opções | AC-3, imposição de controle de acesso |
| Usuários comuns não removem o cofre | Política do bucket que nega excluí-lo a quem não for o root da conta | AC-3, imposição de controle de acesso |

## Como funciona, passo a passo

```
Projeto Terraform ──> script de captura ──> pacote + impressões digitais ──> cofre trancado ──> recibo
```

1. Construir o cofre. O Object Lock precisa ser ligado na criação do bucket.
2. Recriar o armazenamento do Lab 2.3, para haver algo real a documentar.
3. Rodar o script de captura. Ele reúne quatro arquivos: o plano, o estado, o último commit do código e a versão da ferramenta.
4. O script calcula o hash SHA-256 de cada arquivo, compacta tudo e envia um pacote.
5. O cofre aplica a trava de tempo sozinho no envio. Ninguém precisa lembrar de fazer isso.
6. Tentar apagar o pacote.
7. Remover tudo.

## Como sabemos que funciona

Executado em 08/12/2026.

| Verificação | Resultado | Arquivo |
|---|---|---|
| Envio aceito | Um identificador único de versão foi devolvido | [`receipt.json`](../evidence/lab-2-5/receipt.json) |
| Trava aplicada automaticamente | GOVERNANCE, até o dia seguinte | [`retention.json`](../evidence/lab-2-5/retention.json) |
| Arquivos baixados conferem com as impressões digitais | 4 de 4 conferem, nenhum vazio | [`integrity-check.txt`](../evidence/lab-2-5/integrity-check.txt) |
| Apagar a versão travada | **AccessDenied**, e o arquivo continuou lá | [`delete-denied.txt`](../evidence/lab-2-5/delete-denied.txt) |

## Onde a explicação simples falha

Esta é a seção mais importante.

- **A trava de tempo tem chave mestra.** O modo GOVERNANCE permite que uma identidade com a permissão certa a contorne de propósito. Foi exatamente o que fiz na limpeza. Em produção usa-se o modo COMPLIANCE: ninguém remove o objeto antes da data, nem o root da conta.
- **A regra "não apague o cofre" também pode ser removida.** Quem consegue excluir a política do bucket consegue depois excluir o bucket vazio. O Terraform fez isso na limpeza.
- **Só a remoção de uma versão específica foi testada.** Em um bucket com versionamento, um pedido de exclusão sem identificador de versão normalmente apenas esconde o arquivo atrás de um marcador. Esse caso não foi testado aqui.
- **Impressões digitais dentro do envelope não são uma assinatura.** Elas mostram alteração acidental. Quem reconstruir o pacote inteiro pode recalculá-las. Assinar com o Cosign era um passo opcional e não foi feito.
- **O pacote original não existe mais.** Foi removido junto com o cofre depois do lab. Os arquivos acima registram o que aconteceu, mas não é possível baixar aquele pacote hoje. É possível repetir os passos.
- **O script esconde alguns erros.** Se o plano ou o estado não pudessem ser lidos, ele continuaria. Por isso os arquivos baixados foram conferidos quanto ao conteúdo.
- O guia do lab usa a região `us-east-1`. Esta conta só permite `us-east-2`.

## Glossário

| Termo | Significado |
|---|---|
| Evidência | Material que um auditor pode conferir, em vez da palavra de alguém |
| Cadeia de custódia | O registro que mostra que a prova não foi alterada entre a coleta e a revisão |
| Hash (SHA-256) | A impressão digital de um arquivo: mude um caractere e ela muda por completo |
| Object Lock | Recurso do S3 que impede remover uma versão de arquivo até uma data |
| Retenção | Por quanto tempo algo precisa ser guardado |
| Root da conta | A identidade dona de uma conta AWS |
| Cosign | Ferramenta que assina arquivos digitalmente |

## Experimente

```bash
cd terraform/primitives/evidence-vault
terraform init && terraform apply
VAULT=$(terraform output -raw vault_name)
cd ../../..
bash scripts/capture-evidence.sh \
  --workspace terraform/primitives/compliant-s3 \
  --run-id test-001 --vault "$VAULT"
```

O projeto do Lab 2.3 precisa estar aplicado antes. Limpe os dois depois.
