# Playwright Cucumber Framework

[![Quality Gate](https://github.com/PaulSuyCa/playwright-automation-framework/actions/workflows/quality-gate.yml/badge.svg?branch=main)](https://github.com/PaulSuyCa/playwright-automation-framework/actions/workflows/quality-gate.yml)
[![Cross-Browser](https://github.com/PaulSuyCa/playwright-automation-framework/actions/workflows/Playwright.yml/badge.svg?branch=main)](https://github.com/PaulSuyCa/playwright-automation-framework/actions/workflows/Playwright.yml)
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

Requiere Node.js 22 y npm. Usar Git Bash en Windows.

```bash
git clone https://github.com/PaulSuyCa/playwright-automation-framework.git
cd playwright-automation-framework
npm ci
npx playwright install chromium firefox
```

Para incluir WebKit, ejecutar `npx playwright install webkit`. En Linux, utilizar `npx playwright install --with-deps chromium firefox webkit` si se necesitan las dependencias del sistema.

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

Abrir `reports/<browser>/html/index.html` después de ejecutar las pruebas y generar el reporte. El JSON se conserva en `reports/<browser>/cucumber-report.json`; las capturas de escenarios fallidos se almacenan en `screenshots/<browser>/` y se adjuntan al resultado Cucumber cuando es posible.

Cada ejecución reemplaza únicamente las evidencias del navegador seleccionado. Los resultados de distintos navegadores pueden corresponder a ejecuciones diferentes. `npm run clean` elimina todos los reportes y capturas generados. Estos directorios no se versionan.

La validación de evidencias ejecuta un escenario deliberadamente fallido sobre una página HTML local, fuera de `src/features`. Comprueba el código de salida, el error esperado, la captura PNG, su adjunto JSON y el reporte HTML. La prueba de integración es exitosa únicamente si esos controles se cumplen. En CI se conserva un artefacto separado `cucumber-evidence-validation`, sin mezclar el fallo controlado con la regresión de SauceDemo.

## Integración continua

| Workflow | Responsabilidad |
| --- | --- |
| Security and Quality Gate | npm ci, pruebas unitarias, integración de selección de tags, typecheck, dry-run Gherkin y auditoría de todas las severidades |
| Tests Playwright + Cucumber | Regresión Chromium, Firefox y WebKit; artefactos y resumen por navegador; check consolidado |
| Tests Playwright + Cucumber - tags | Ejecución manual por navegador y expresión de tags |

Los workflows automáticos se ejecutan en pull requests a main y pushes a main. La regresión también admite ejecución manual. La matriz no cancela los demás navegadores por un fallo, limita la concurrencia contra el demo y publica evidencias cuando existen, con retención de siete días.

Los checks previstos para proteger main son `Dependency audit and BDD checks` y `Cross-Browser Quality Gate`. El criterio de publicación es que todos los controles obligatorios estén aprobados y la auditoría detecte cero vulnerabilidades (críticas, altas, moderadas y bajas).

## Mantenimiento

Mantener los escenarios en Gherkin, los steps orientados al comportamiento y las interacciones en Page Objects. Utilizar Conventional Commits, Semantic Versioning y pull requests para los cambios. Registrar mejoras futuras en Issues y Milestones; conservar los tags históricos y publicar releases únicamente después de validar los controles de calidad.

## Alcance

SauceDemo es un entorno público de demostración; su disponibilidad y comportamiento pueden variar. Los resultados corresponden a una ejecución concreta y no constituyen garantía de estabilidad del sitio. Este framework se centra en pruebas web BDD; las pruebas API y de performance corresponden a otros proyectos.

## Autor

[Paul Suybate](https://github.com/PaulSuyCa) — QA Automation Engineer / Quality Engineer.
