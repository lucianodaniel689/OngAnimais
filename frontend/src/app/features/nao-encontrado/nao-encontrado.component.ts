import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/**
 * Página "não encontrada" (404, design do Figma "Página 404"): etiqueta rosa inclinada com "404",
 * pendurada por um barbante, a mensagem e os caminhos para continuar. Exibida para qualquer URL
 * desconhecida **e** para rotas
 * protegidas acessadas sem permissão (`authGuard`/`adminGuard` renderizam esta página
 * mantendo a URL digitada) — assim quem não tem acesso não consegue distinguir uma área
 * restrita de uma página que não existe.
 */
@Component({
  selector: 'app-nao-encontrado',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <section class="nao-encontrado">
      <div class="nao-encontrado__pendurada" aria-hidden="true">
        <span class="nao-encontrado__barbante"></span>
        <div class="etiqueta nao-encontrado__etiqueta">
          <mat-icon>search</mat-icon>
          <span class="nao-encontrado__codigo">404</span>
        </div>
      </div>
      <div class="nao-encontrado__mensagem">
        <h1>Página não encontrada</h1>
        <p>O endereço que você acessou não existe ou foi removido.</p>
      </div>
      <div class="nao-encontrado__acoes">
        <a mat-flat-button class="botao-cta" routerLink="/adotar">Ver animais para adoção</a>
        <a mat-stroked-button class="nao-encontrado__secundaria" routerLink="/">Ir para o início</a>
      </div>
    </section>
  `,
  styles: `
    .nao-encontrado {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 28px;
      padding: var(--esp-6) var(--esp-5) 56px;
      text-align: center;
    }

    /* Etiqueta rosa inclinada (-5°) presa por um barbante ondulado que entra até o furo. */
    .nao-encontrado__pendurada {
      position: relative;
      padding-top: 58px;
    }

    .nao-encontrado__barbante {
      position: absolute;
      top: 0;
      left: calc(50% - 4px);
      z-index: 1;
      width: 30px;
      height: 76px;
      background-color: var(--cor-texto-suave);
      opacity: 0.7;
      mask: url('/etiqueta/barbante-ondulado.svg') center / 100% 100% no-repeat;
    }

    .nao-encontrado__etiqueta {
      --etiqueta-fundo: var(--cor-primaria-clara);
      --etiqueta-furo-y: 18px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 268px;
      height: 214px;
      padding: 47px 0 20px;
      transform: rotate(-5deg);
      filter: var(--etiqueta-sombra-elevada);
      color: var(--cor-link);
    }

    .nao-encontrado__etiqueta mat-icon {
      width: 30px;
      height: 30px;
      font-size: 30px;
    }

    .nao-encontrado__codigo {
      font-family: var(--fonte-cartaz);
      font-size: 112px;
      font-weight: 400;
      line-height: 1;
    }

    .nao-encontrado__mensagem {
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-width: 580px;
    }

    .nao-encontrado h1 {
      margin: 0;
      font-family: var(--fonte-cartaz);
      font-size: 44px;
      font-weight: 400;
      line-height: 1.05;
      text-transform: uppercase;
    }

    .nao-encontrado p {
      margin: 0;
      color: var(--cor-texto-suave);
      font-size: var(--texto-md);
      line-height: 24px;
    }

    /* Celular: botões empilhados na largura toda, a principal em cima. */
    .nao-encontrado__acoes {
      display: flex;
      flex-direction: column;
      gap: 12px;
      width: 100%;
      max-width: 342px;
    }

    .nao-encontrado__secundaria {
      --mdc-outlined-button-container-height: 52px;
      font-size: var(--texto-md);
    }

    @media (min-width: 769px) {
      .nao-encontrado {
        padding-top: var(--esp-6);
      }

      .nao-encontrado h1 {
        font-size: 56px;
      }

      .nao-encontrado__acoes {
        flex-direction: row;
        justify-content: center;
        width: auto;
        max-width: none;
      }
    }
  `,
})
export class NaoEncontradoComponent {}
