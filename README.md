# Chemexpertz Ltd. website

The official website of Chemexpertz Ltd., a specialty chemicals distributor in Dhaka, Bangladesh.
Built with [Astro](https://astro.build) and TypeScript.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.23.4 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:4321. The page updates by itself when you save a file.

## Commands

| Command                 | What it does                                                   |
| ----------------------- | -------------------------------------------------------------- |
| `npm run dev`           | Starts the site for working on it                              |
| `npm run build`         | Makes the finished site in `dist/`                             |
| `npm run start`         | Runs the finished site as it runs online                       |
| `npm run preview`       | Builds and then runs it                                        |
| `npm run verify`        | Every check: formatting, lint, types, tests, build and browser |
| `npm run test:browsers` | The browser tests in Chrome, Firefox and Safari's engine       |
| `npm run format`        | Tidies the formatting of all files                             |
| `npm run audit`         | Looks for known security problems in the packages              |
| `npm run deploy`        | Puts the site online (docs/DEPLOYMENT.md)                      |

The browser tests use the Google Chrome installed on the computer.

## Change something

| To change                   | Edit                                                     |
| --------------------------- | -------------------------------------------------------- |
| An API product              | `src/content/ingredients.yaml` (`bottle` is its picture) |
| Packaging, dairy or textile | `src/content/product-groups.yaml`                        |
| Services                    | `src/content/services.yaml`                              |
| Partners                    | `src/content/partners.yaml` and `src/assets/partners/`   |
| Address, phones, emails     | `src/config/company.ts`                                  |
| Menu                        | `src/config/navigation.ts`                               |
| Colours, fonts, corners     | `src/styles/tokens.css`                                  |
| Text of a section           | that section's file in `src/components/sections/`        |
| Clips and pictures          | `src/assets/` (keep the file name)                       |

Each content file explains its own fields at the top. Facts come only from `docs/COMPANY_FACTS.md`.

## Documents

- [Project brief](docs/PROJECT_BRIEF.md): pages and scope
- [Architecture](docs/ARCHITECTURE.md): how the project is built
- [Design system](docs/DESIGN_SYSTEM.md): colours, type and motion
- [Security](SECURITY.md): protections, and what to check before launch
- [Deployment](docs/DEPLOYMENT.md): putting it online
- [Content rules](docs/CONTENT_RULES.md) and [company facts](docs/COMPANY_FACTS.md)
- [Definition of done](docs/DEFINITION_OF_DONE.md)
- [Progress](docs/PROGRESS.md) and [decisions](docs/DECISIONS.md)
