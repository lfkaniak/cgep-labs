[English (US)](README.md) · **Português (Brasil)**

# cgep-labs

Laboratórios do programa **Certified GRC Engineering Professional (CGEP)**, do [GRC Engineering Club](https://github.com/GRCEngClub/cgep-labs). GRC significa Governança, Riscos e Conformidade.

Conformidade como código: infraestrutura construída com Terraform, controles impostos por política como código (OPA/Rego, Conftest) e evidências capturadas, assinadas e mantidas com cadeia de custódia.

## Em palavras simples

Empresas prometem proteger dados. Este repositório pratica como **cumprir essa promessa automaticamente e provar**:

1. **Descrever** uma infraestrutura segura em arquivos de texto, para a segurança não depender de memória.
2. **Conferir** a descrição contra regras antes de construir qualquer coisa.
3. **Guardar a prova** do que foi construído em um lugar onde é difícil apagar.

Cada lab concluído tem uma página escrita com o método Feynman: primeiro a explicação simples, depois o detalhe técnico e uma lista honesta do que o lab **não** prova.

## Organização

```
docs/                   Uma explicação em linguagem simples por lab concluído
terraform/primitives/   Unidades independentes, aplicadas diretamente
terraform/baselines/    Configuração da conta inteira
terraform/modules/      Módulos reutilizáveis de conformidade
scripts/                Scripts compartilhados
evidence/lab-X-Y/       Provas coletadas, uma pasta por lab
```

Código e evidência ficam separados de propósito: o revisor encontra tudo o que um lab produziu em `evidence/lab-X-Y/`.

## Labs

| Lab | Tema | A pergunta que responde | Situação | Explicação |
|-----|------|-------------------------|----------|------------|
| 2.3 | Primeiro recurso em conformidade (AWS S3) | Um armazenamento pode nascer seguro? | ✅ | [Ler](docs/lab-2-3.pt-BR.md) |
| 2.4 | Módulos Terraform para conformidade (GCP) | Um padrão seguro pode ser reutilizado sem que o usuário desligue a segurança? | ⏳ | |
| 2.5 | Infraestrutura como código como evidência (AWS) | A prova pode ser guardada de forma difícil de apagar? | ✅ | [Ler](docs/lab-2-5.pt-BR.md) |
| 3.3 | Políticas de conformidade em Rego (GCP) | Um computador pode ler um plano e recusar o que é inseguro? | ✅ | [Ler](docs/lab-3-3.pt-BR.md) |
| 3.4 | Política como código com Terraform via Conftest (AWS) | A mesma regra pode proteger outra nuvem? | ✅ | [Ler](docs/lab-3-4.pt-BR.md) |
| 4.3 | Esteira de evidências de GRC (AWS + GitHub Actions) | Verificações e provas podem rodar a cada mudança? | ✅ | [Ler](docs/lab-4-3.pt-BR.md) |
| 4.4 | Gestão de evidências e cadeia de custódia (AWS) | Qualquer pessoa pode verificar que a prova não foi alterada? | ✅ | [Ler](docs/lab-4-4.pt-BR.md) |
| 5.2 | Base de serviços de segurança da AWS | A AWS pode vigiar a conta continuamente? | ✅ | [Ler](docs/lab-5-2.pt-BR.md) |
| 5.4 | Base de serviços de segurança do GCP | O Google Cloud pode fazer o mesmo? | ⏳ | |
| 6.1 | Introdução ao OSCAL | Documentos de conformidade podem ser lidos por máquinas? | ✅ | [Ler](docs/lab-6-1.pt-BR.md) |

## Região da AWS

Pense em um prédio onde a administração só libera um andar para obras. Os guias usam `us-east-1`, mas esta conta de laboratório está sob uma organização cuja política de controle de serviços nega a criação de recursos fora de `us-east-2`. Por isso todo lab de AWS roda em `us-east-2`.

## Ferramentas

Terraform · AWS CLI v2 · Google Cloud CLI · OPA · Conftest · Cosign · compliance-trestle

## Varredura de segredos

É um porteiro que revista a bagagem antes de ela sair de casa. Um gancho de pré-commit com o [gitleaks](https://github.com/gitleaks/gitleaks) bloqueia commits que contenham credenciais. Este repositório é público e guarda evidências do Terraform, por isso a verificação roda antes de cada commit. Ative uma vez por clone:

```bash
git config core.hooksPath .githooks
```
