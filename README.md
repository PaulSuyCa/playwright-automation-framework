# Playwright Cucumber Framework

[![Quality Gate](https://github.com/PaulSuyCa/playwright-cucumber-framework/actions/workflows/quality-gate.yml/badge.svg?branch=main)](https://github.com/PaulSuyCa/playwright-cucumber-framework/actions/workflows/quality-gate.yml)
[![Cross-Browser](https://github.com/PaulSuyCa/playwright-cucumber-framework/actions/workflows/Playwright.yml/badge.svg?branch=main)](https://github.com/PaulSuyCa/playwright-cucumber-framework/actions/workflows/Playwright.yml)
[![Release](https://img.shields.io/github/v/release/PaulSuyCa/playwright-cucumber-framework)](https://github.com/PaulSuyCa/playwright-cucumber-framework/releases/latest)
![Node.js 22](https://img.shields.io/badge/Node.js-22-339933)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)

Framework de automatización web E2E basado en **Behavior-Driven Development (BDD)**, construido con Playwright, Cucumber.js y TypeScript sobre [SauceDemo](https://www.saucedemo.com/). Evoluciona un reto técnico hacia una solución mantenible, reproducible y con controles de calidad automatizados.

## Arquitectura

Cucumber ejecuta los escenarios Gherkin y sus step definitions. Los Page Objects encapsulan las interacciones y aserciones sobre la interfaz; Custom World y los hooks administran el contexto aislado y las evidencias de cada escenario. Playwright proporciona los navegadores y aserciones con espera automática; no se utiliza Playwright Test como runner de escenarios.

```text
.
├── .github/workflows/       # Quality Gate, regresión y ejecución manual
├── scripts/
│   ├── clean.js             # Limpieza de artefactos generados
│   ├── run-bdd.js           # Orquestación de navegadores y tags
│   ├── execution-summary.js # Métricas, consola y reporte consolidado
│   ├── consolidate-ci-report.js # Consolidación de artefactos CI
│   └── generate-html-report.js
├── src/
│   ├── features/            # Escenarios Gherkin
│   │   ├── login.feature
│   │   ├── locked-user.feature
│   │   ├── cart.feature
│   │   └── checkout.feature
│   ├── pages/               # Page Objects tipados
│   ├── step-definitions/    # Definiciones de pasos reutilizables
│   └── support/             # Custom World y hooks
├── tests/
│   ├── fixtures/evidence/  # Escenario aislado de fallo controlado
│   ├── integration/        # Selección y validación de evidencias
│   └── unit/               # Pruebas unitarias del runner
├── cucumber.cjs             # Configuración centralizada de Cucumber
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## Stack tecnológico

| Tecnología | Versión validada / función |
| --- | --- |
| Node.js | 22 (CI) |
| Cucumber.js | 13.3.0 |
| Playwright | 1.65.2 (lockfile) |
| TypeScript | 5.8.3 (lockfile) |
| Gherkin | Escenarios de negocio en español |
| Multiple Cucumber HTML Reporter | Reportes HTML por navegador |
| GitHub Actions | CI/CD y Quality Gates |

## Instalación

Requiere Git, Node.js 22 (versión utilizada en CI) y npm. En Windows, ejecutar los comandos desde Git Bash.

```bash
node -v
npm -v
git --version
```

```bash
git clone https://github.com/PaulSuyCa/playwright-cucumber-framework.git
cd playwright-cucumber-framework
npm ci
npx playwright install chromium firefox webkit
```

Para ejecutar únicamente Chromium, basta con instalar ese navegador mediante `npx playwright install chromium`. En Linux, utilizar `npx playwright install --with-deps chromium firefox webkit` si se necesitan las dependencias del sistema.

Si ya existe una copia local, desde su directorio (con el árbol de trabajo limpio):

```bash
git remote set-url origin https://github.com/PaulSuyCa/playwright-cucumber-framework.git
git switch main
git pull --ff-only origin main
npm ci
npx playwright install chromium firefox webkit
```

## Ejecución

```bash
npm test                           # Chromium por defecto
npm run test:chromium
npm run test:firefox
npm run test:webkit
npm run test:allLocal              # Chromium + Firefox
npm run test:allRemote             # Chromium + Firefox + WebKit
npm run test:chromium:tag -- @Login
npm run test:firefox:tag -- --tags "@Login and not @LoginError"
npm run test:runner                # Pruebas unitarias
npm run test:selection             # Selección de escenarios (sin navegador)
npm run test:evidence              # Fallo controlado aislado (requiere Chromium)
npm run typecheck                  # Validación TypeScript
npm audit --audit-level=low       # Todas las severidades
```

La configuración de rutas, carga de TypeScript y formato de consola reside en `cucumber.cjs`. El runner selecciona los navegadores y las rutas de evidencia. Las pruebas de integración verifican expresiones de tags sin abrir navegadores; en CI también se comprueba que una ejecución vacía devuelve código de salida distinto de cero, sin borrar evidencias locales.

El tag predeterminado es `@SauceDemo`. Las ejecuciones por tags requieren una expresión válida; si no seleccionan escenarios, el runner devuelve un error. Los perfiles de varios navegadores ejecutan de forma secuencial y devuelven un código distinto de cero si alguno falla.

## Validación local

Desde la raíz del repositorio, después de instalar dependencias y navegadores:

```bash
npm run typecheck
npm audit --audit-level=low
npm run test:runner
npm run test:selection
npm run test:allRemote
npm run report
npm run test:evidence
```

La versión v1.0.0 se validó en GitHub Actions (Ubuntu). El pipeline incorpora además una comprobación específica en Windows para la selección de escenarios y el fallo controlado de evidencias, sin duplicar la regresión contra SauceDemo. Los siguientes valores son los resultados esperados para esa versión, no una certificación de una ejecución local:

| Control | Resultado esperado |
| --- | --- |
| TypeScript | Sin errores |
| Auditoría de dependencias | 0 vulnerabilidades detectadas |
| Pruebas unitarias del runner y reporting | 24 aprobadas |
| Selección de escenarios | 4 aprobadas, 1 omitida fuera de CI |
| Regresión de tres navegadores | 6 escenarios por navegador (18 ejecuciones) |
| Reportes HTML | Resumen de ejecución y detalle por navegador |
| Prueba de evidencias | 1 aprobada, con fallo intencional verificado internamente |

La prueba de rechazo de una selección vacía se ejecuta exclusivamente con la configuración de CI para no reemplazar reportes locales existentes. La prueba de evidencias usa un directorio temporal y lo limpia al finalizar; el artefacto separado se conserva en CI. Si `npm audit` detecta nuevas vulnerabilidades, investigar antes de realizar cambios de dependencias; no ejecutar `npm audit fix --force` como solución automática.

La consola mantiene el detalle de Cucumber y muestra una tabla final con el resultado, métricas y duración por navegador.

## Cobertura

| Módulo | Escenarios | Tags |
| --- | ---: | --- |
| Login | 3 | @Login, @LoginError (usuario bloqueado) |
| Carrito | 2 | @Carrito |
| Checkout | 1 | @Checkout |
| **Total por navegador** | **6** | @SauceDemo |

Incluye acceso válido, credenciales inválidas, usuario bloqueado, adición de productos, verificación de carrito y confirmación de compra simulada. No se realizan transacciones monetarias reales.

## Reportes y evidencias

```bash
npm run report
```

En ejecución local, `npm run report` abre automáticamente la vista consolidada en una ventana del Chromium instalado por Playwright, usando un perfil dedicado en `.playwright/report-browser-profile` (ignorado por Git y separado de los reportes). No depende de la asociación de archivos HTML del sistema. Para generar el reporte sin abrir el navegador, usar `npm run report -- --no-open`. En GitHub Actions no se abre ninguna ventana. Si Chromium no está instalado, ejecutar `npx playwright install chromium` o abrir el HTML desde un navegador existente.

Abrir **`reports/index.html`** para consultar el resultado global de la última ejecución: escenarios aprobados, fallidos, otros estados, duración, tags, resultados por navegador y escenarios individuales. Desde esa página se accede al detalle HTML de cada navegador en `reports/<browser>/html/index.html`. El manifiesto `reports/execution.json` delimita los resultados de la última invocación del runner, sin mezclar ejecuciones previas. El JSON se conserva en `reports/<browser>/cucumber-report.json`; las capturas de escenarios fallidos se almacenan en `screenshots/<browser>/` y se adjuntan al resultado Cucumber cuando es posible.

Cada ejecución reemplaza únicamente las evidencias del navegador seleccionado. Los reportes individuales de navegadores no seleccionados pueden permanecer en disco, pero quedan excluidos de la vista consolidada. Una ejecución incompleta o sin datos no aparece como aprobada. En CI, cada job de la matriz conserva su reporte individual. El job `Consolidated BDD report` reúne únicamente los tres artefactos de regresión del mismo workflow en `cucumber-consolidated`: descargar, extraer y abrir `reports/index.html`. La duración global de CI corresponde al intervalo entre el inicio del primer navegador y el final del último. Los artefactos de fallo controlado y de Windows quedan separados. Si falta un artefacto o no coincide con la ejecución, el reporte no se presenta como aprobado. `npm run clean` elimina todos los reportes y capturas generados. Estos directorios no se versionan.

La validación de evidencias ejecuta un escenario deliberadamente fallido sobre una página HTML local, fuera de `src/features`. Comprueba el código de salida, el error esperado, la captura PNG, su adjunto JSON y el reporte HTML. La prueba de integración es exitosa únicamente si esos controles se cumplen. En CI se conserva un artefacto separado `cucumber-evidence-validation`, sin mezclar el fallo controlado con la regresión de SauceDemo.

## Integración continua

| Workflow | Responsabilidad |
| --- | --- |
| Security and Quality Gate | npm ci, pruebas unitarias, integración de selección de tags, typecheck, dry-run Gherkin y auditoría de todas las severidades |
| Tests Playwright + Cucumber | Regresión Chromium, Firefox y WebKit; validación aislada del tooling BDD en Windows; artefactos individuales, reporte global y check consolidado |
| Tests Playwright + Cucumber - tags | Ejecución manual por navegador y expresión de tags |

Los workflows automáticos se ejecutan en pull requests a main y pushes a main. La regresión también admite ejecución manual. La matriz no cancela los demás navegadores por un fallo, limita la concurrencia contra el demo y publica evidencias cuando existen, con retención de siete días.

Los checks obligatorios para proteger `main` son `Dependency audit and BDD checks` y `Cross-Browser Quality Gate`. El criterio de publicación es que todos los controles obligatorios estén aprobados y la auditoría detecte cero vulnerabilidades (críticas, altas, moderadas y bajas).

## Versionado y evolución

- [Release estable v1.0.0](https://github.com/PaulSuyCa/playwright-cucumber-framework/releases/tag/v1.0.0).
- [Entrega original v0.1.0-challenge](https://github.com/PaulSuyCa/playwright-cucumber-framework/tree/v0.1.0-challenge).
- [Backlog y Milestone v1.1.0](https://github.com/PaulSuyCa/playwright-cucumber-framework/milestone/1).

La protección de `main` exige pull requests y los Quality Gates indicados. Las versiones publicadas se conservan mediante tags inmutables por política del proyecto.

## Mantenimiento

Mantener los escenarios en Gherkin, los steps orientados al comportamiento y las interacciones en Page Objects. Utilizar Conventional Commits, Semantic Versioning y pull requests para los cambios. Registrar mejoras futuras en Issues y Milestones; conservar los tags históricos y publicar releases únicamente después de validar los controles de calidad.

## Alcance

SauceDemo es un entorno público de demostración; su disponibilidad y comportamiento pueden variar. Los resultados corresponden a una ejecución concreta y no constituyen garantía de estabilidad del sitio. Este framework se centra en pruebas web BDD; las pruebas API y de performance corresponden a otros proyectos.

## Autor

[Paul Suybate](https://github.com/PaulSuyCa) — QA Automation Engineer / Quality Engineer.
