# Kaustubh Duse — Portfolio

Personal portfolio of **Kaustubh Duse**, Backend Developer at Wiingy and a 2026
Computer Science graduate of IIIT Vadodara (Gandhinagar Campus).

Built with React 19, TypeScript, Vite, Tailwind CSS and Three.js (via
`@react-three/fiber` + `drei`), deployed on Netlify.

## Sections

| Section         | Content                                                                 |
| --------------- | ----------------------------------------------------------------------- |
| Hero            | 3D desktop model, intro                                                 |
| About           | Short bio + what I work on (backend, distributed systems, DevOps, AI)   |
| Work Experience | Wiingy — Backend Developer and Backend Developer Intern                 |
| Technologies    | 3D tech spheres (TypeScript, Node, Redis, RabbitMQ, Kubernetes, AWS, …) |
| Projects        | SportSync, Medical Report Intelligence, SAP O2C Graph Chat, AI Voice Tutor, Loan Eligibility Engine |
| Contact         | reCAPTCHA-protected form, delivered via Resend                          |

## Getting started

```bash
pnpm install        # or npm install
cp .env.example .env
pnpm dev            # http://localhost:5173
```

Other scripts:

```bash
pnpm build          # production build to dist/
pnpm preview        # preview the production build
pnpm check-types    # tsc --noEmit
```

## Environment variables

The contact form needs these. See `.env.example` for the full list.

| Variable                 | Purpose                                            |
| ------------------------ | -------------------------------------------------- |
| `RESEND_API_KEY`         | Resend API key used to send the contact email       |
| `RESEND_FROM_EMAIL`      | Verified "from" address                             |
| `CONTACT_TO_EMAIL`       | Inbox that receives contact submissions             |
| `CONTACT_SITE_URL`       | Public site URL, used in the email templates        |
| `VITE_RECAPTCHA_SITE_KEY`| reCAPTCHA v3 site key (client)                      |
| `RECAPTCHA_SECRET_KEY`   | reCAPTCHA v3 secret (Netlify function)              |

Without `VITE_RECAPTCHA_SITE_KEY` the form is hidden and the section shows a
"currently unavailable" message — everything else still runs.

## Where the content lives

Almost all copy and data is in **`src/constants/index.ts`**: nav links, services,
technologies, experience timeline, projects and social links. Images are
registered in **`src/assets/index.ts`**.

Project cards currently use generated SVG placeholders in
`src/assets/projects/`. Drop a real screenshot in that folder and swap the
import in `src/assets/index.ts` to replace one.

## Deployment

Netlify. The contact endpoint is a Netlify Function at
`netlify/functions/contact.ts`, served at `/api/contact`.

## Credits

Based on the open-source [3d-portfolio](https://github.com/sanidhyy/3d-portfolio)
template by [Sanidhya Kumar Verma](https://github.com/sanidhyy), MIT licensed.
The original copyright notice is retained in [LICENSE.md](LICENSE.md). All
content, copy, projects and assets in this fork are my own.

## Contact

- GitHub: [@kaustubhduse](https://github.com/kaustubhduse)
- LinkedIn: [kaustubhduse](https://www.linkedin.com/in/kaustubhduse)
- Email: kaustubhduse2004@gmail.com
