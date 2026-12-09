# Sales, Acquisition and Communities Plan (GTM "Start Small, Then Grow")

> **Origin:** Strategic conclusion after the field meeting with **ZAKA (Eng. José Miguel)** and the close of Tridi's unified prototype (`trytridi.com`).  
> **Guiding principle:** *"Start small, then grow"*. Cold-reaching a robotics giant (Boston Dynamics, Figure, corporate ABB) takes 12–18 months of bureaucracy. In contrast, **industrial automation integrators (SIs), mid-size machinery makers (OEMs) and applied robotics labs** have real pain today, agile budgets, and make decisions in days.

---

## 1. The Sales Ladder ("Start Small, Then Grow")

Instead of selling "an abstract Physical AI platform", we come in by solving a concrete, urgent bottleneck in 3 progressive steps:

| Step | Customer Profile (ICP) | Real pain they have today | How Tridi comes in (Hook offer) | Target cycle / ticket |
| --- | --- | --- | --- | --- |
| **1. Fast Entry (Weeks 1–4)** | **System Integrators (PLC / SCADA)**, industrial retrofit shops and **university / private robotics labs** (Venezuela, Mexico, Colombia, US, Spain). | They lose bids because the end customer does not understand a 2D drawing (`P&ID` / `CAD`), or they burn days at the plant debugging `Ladder / ST` logic on real iron because **Siemens NX MCD / Emulate3D cost $15k–$25k/year per seat**. | **"Drawing to Simulation in 48h" pilot:** They send us a P&ID/CAD or a video of a cell/machine and we deliver the interactive 3D twin on `trytridi.com` + validation of their control logic, so they can show it to their customer or commission without risk. | **1 to 2 weeks** (Paid pilot of $300–$1,500 or a monthly subscription of $199–$499/month per integrator). |
| **2. Industrial Expansion (Months 2–3)** | **Mid-size machinery OEMs** (packaging machines, palletizers, food/beverage lines, agro-industry) and integrators with 5–30 engineers. | Every new machine needs sequences reprogrammed from scratch and engineers sent for weeks to the customer's plant for start-up (*commissioning*). | **Tridi Assembler B2B SaaS:** Generation of MuJoCo physics scenes from their drawings + virtual commissioning + export of deterministic blocks (`IEC 61131-3 ST` / C). | **2 to 4 weeks** ($500–$2,500/month recurring). |
| **3. Robotics & Physical AI (Months 3–6)** | **Startups and companies in mobile robotics (AMRs, rovers), cells with arms (UR, Fanuc, xArm) and humanoid builders (Unitree G1/H1).** | They have the hardware, but their *Sim-to-Real* gap breaks policies when moving from the simulator to the physical robot (as we solved in the Luigi Lab 3/4 case). | **Tridi Sim-to-Real Pipeline:** Training from video / RL with *Domain Randomization* + delivery of an `ONNX at 50 Hz` policy + a deterministic C/firmware controller with a physical transfer guarantee. | **1 to 2 months** ($2,000–$10,000+ per project/license). |

---

## 2. Exact Communities to Get Into (Reddit, Discord, Forums)

We are not going to spam sales links. The strategy in engineering communities is **"Show, Don't Tell" (Engineering in public)**: post short videos (15–30 s) showing a P&ID/CAD or a human video turning into a MuJoCo physics simulation + PLC/C code running in the browser (`trytridi.com`), answer technical questions and open DMs with the people who comment.

### A. Automation, PLC and Industrial Integrator Community

1. **Reddit (Organic traffic from plant engineers and integrators):**
   - **[`r/PLC`](https://www.reddit.com/r/PLC/)** (~95,000 members): The most important community in the world of PLC programmers (Siemens TIA Portal, Allen-Bradley Studio 5000, Codesys, Beckhoff) and system integrators.
     - *Post angle:* Show how we are building a light web alternative to *Factory I/O* and *Siemens NX MCD* that reads P&ID/CAD drawings and simulates real physics in MuJoCo in the browser without $20k licenses. Ask integrators for honest feedback on which protocols (`Modbus TCP`, `OPC-UA`, `S7`) or blocks they need first.
   - **[`r/industrialengineering`](https://www.reddit.com/r/industrialengineering/)** and **[`r/Manufacturing`](https://www.reddit.com/r/Manufacturing/)**: Plant engineers, continuous improvement and OEM shop owners.
   - **[`r/mechatronics`](https://www.reddit.com/r/mechatronics/)** and **[`r/automation`](https://www.reddit.com/r/automation/)**: Designers of special machines and automated cells.

2. **Technical and Industrial Forums (Where integrator owners are):**
   - **[PLCTalk.net](https://www.plctalk.net/forums/)**: The classic number 1 forum of North American and Latin American integrators.
   - **[Control.com](https://control.com/forums/)**: Community of control and process automation engineers.
   - **[Inductive Automation Forum (Ignition)](https://forum.inductiveautomation.com/)**: Integrators who use Ignition are the most modern and the most open to adopting new cloud/web software.

3. **Discord and Automation Groups:**
   - **`r/PLC` Discord** (linked in the `r/PLC` sidebar): `#general`, `#projects`, `#networking` channels with engineers active every day.
   - **OpenPLC / Factory I/O Communities**: Engineers who already want to simulate plants in 3D to test Ladder/ST logic before going to the field.

---

### B. Robotics, Sim-to-Real and Physical AI Community

1. **Key Discord servers:**
   - **LeRobot (Hugging Face Robotics Discord)**: 25,000+ engineers building robotic arms, rovers and humanoids with imitation learning. Ideal channel to show the `Video → 3D Pose → MuJoCo → ONNX 50 Hz` pipeline.
   - **Unitree Robotics Community / Discord**: Real buyers of **Unitree G1, H1 and Go2** (universities, corporate labs and startups) whose physical robot sits idle because they cannot train stable policies beyond the factory modes.
   - **MuJoCo Discussions (GitHub DeepMind) & Discord**: Physics simulation developers who value that Tridi runs MuJoCo WASM at 500 Hz + ONNX at 50 Hz directly on the web.
   - **ROS / Open Robotics Discord & [ROS Discourse](https://discourse.ros.org/)**: *ROS-Industrial*, *Simulation* and *MoveIt* categories.

2. **Robotics subreddits:**
   - **[`r/robotics`](https://www.reddit.com/r/robotics/)**, **[`r/ROS`](https://www.reddit.com/r/ROS/)** and **[`r/ControlTheory`](https://www.reddit.com/r/ControlTheory/)**:
     - *Post angle:* The real **Luigi Lab 3 & Lab 4 (Sim-to-Real)** case: how we went from policies that crashed in the physical world to reaching `0 collisions` with *Domain Randomization* + a hybrid architecture, and how anyone can try the interactive lab at `trytridi.com/#/simulations`.

---

## 3. B2B Directories and Associations (Where to get lists with name, company and contact)

So we do not depend only on organic posts, these 4 public directories give us **thousands of integrator companies filtered by country and specialty** for direct *outbound*:

1. **CSIA — Control System Integrators Association (`controlsys.org` / Industrial Automation Exchange):**
   - Global public directory of automation integrator companies.
   - It can be filtered by **Mexico, Colombia, Chile, Argentina, Brazil, Spain and the US.** Each entry has the integrator's website, the industries they serve (food, pharma, packaging, water) and its executives.
2. **Siemens Solution Partner Finder & Rockwell Automation PartnerNetwork Directory:**
   - Official search tools for all certified *System Integrators* and *OEM Partners* by country. These are companies that live from delivering automation projects and need simulation and virtual commissioning tools.
3. **A3 — Association for Advancing Automation (`automate.org`):**
   - Directory of robotic cell and machine vision integrators in the Americas.
4. **Industrial Chambers and Local Network (LATAM — Direct dealing in Spanish):**
   - **Venezuela (Immediate local advantage in Barquisimeto, Valencia, Caracas):**
     - **CIEL (Cámara de Industriales del Estado Lara)** and companies in the Barquisimeto Industrial Zone (food, packaging, metalworking, agro-industry).
     - **ZAKA's network (Eng. José Miguel)** and fellow integrators in Carabobo/Aragua/Miranda.
     - **Student chapters and robotics/mechatronics labs (UNEXPO, USB, UCV, UCAB, ULA)** to keep adding validated physical cases like Luigi.
   - **Mexico (Building on Crol's ERP/industrial context):**
     - Integrators and OEM makers in **Monterrey (Nuevo León), Querétaro, Bajío (Guanajuato) and Guadalajara**.
   - **Colombia:**
     - Industrial integrators in **Medellín (Antioquia), Bogotá and Cali** (ANDI members and food/packaging integrators).

---

## 4. Conferences and Trade Shows to Connect At (2026–2027)

There is no need to pay for a $15,000 booth: the proven strategy in B2B startups is to attend as a visitor with **the demo running live on the iPad / laptop (`trytridi.com`)**, book 25 meetings in advance through the event app with exhibitors (OEM machinery and integrator exhibitors are required to be at their booth and always want to talk) and close pilots right there.

| Event | Place / Date | Why it is key for Tridi |
| --- | --- | --- |
| **Automate Show (A3)** | US (Chicago / Detroit) | The largest automation and industrial robotics show in North America (800+ exhibitors of cells, PLCs, AMRs and humanoids). |
| **EXPO PACK México / Guadalajara** | CDMX / Guadalajara | Full of mid-size makers of packaging, wrapping and food processing machinery from all of Latin America. |
| **Feria Internacional de Bogotá (FIB) / Colombiaplast** | Bogotá, Colombia | Meeting point for integrators and industrial plants in the Andean region. |
| **SPS (Smart Production Solutions)** | Atlanta (US) / Nuremberg (Germany) | 100% focused on industrial control, PLCs, digital twins and *Virtual Commissioning*. |
| **ICRA / IROS / CoRL / ROSCon** | International / US | The conferences where all the Sim-to-Real, humanoid and robot learning technical teams are. |
| **San Francisco Robotics & YC Ecosystem** | Bay Area, CA (Jan–Mar 2027) | Weekly robotics/Physical AI meetups in SF, Silicon Valley Robotics (`svrobotics.org`) and the direct network of YC founders. |

---

## 5. Weekly Sales Execution Playbook (How we run it in parallel with the product)

### Direct Outreach Script (LinkedIn / Email / WhatsApp to Integrator Owners)

> **Rule:** Short (4 lines max), engineer to engineer, no cliché words, and with a link that opens in 2 seconds with no login.

**Spanish Version (LATAM / Spain Integrators; kept in Spanish on purpose because it is sent as-is):**
> *"Hola [Nombre], vi los proyectos de automatización e integración de [Empresa] en [sector, ej. alimentos/packaging].*  
> *Somos un equipo de ingenieros venezolanos (aplicando a YC) y construimos **Tridi** (`https://trytridi.com/#/assembler`): una herramienta web que convierte planos P&ID / CAD en una simulación física 3D interactiva (MuJoCo) y código de control determinista (`ST` / C) para validar la lógica y mostrarle la línea funcionando al cliente antes de tocar hierro.*  
> *Estamos buscando 3 integradoras para hacerles gratis el gemelo físico 3D de un plano que tengan activo esta semana y recibir su feedback técnico. ¿Tienes 10 min este jueves para mostrártelo?"*

*English meaning of the Spanish version:* "Hi [Name], I saw [Company]'s automation and integration projects in [sector, e.g. food/packaging]. We are a team of Venezuelan engineers (applying to YC) and we built **Tridi** (`https://trytridi.com/#/assembler`): a web tool that turns P&ID / CAD drawings into an interactive 3D physics simulation (MuJoCo) and deterministic control code (`ST` / C) to validate the logic and show the customer the line working before touching iron. We are looking for 3 integrators to build, for free, the 3D physical twin of a drawing they have active this week and get their technical feedback. Do you have 10 min this Thursday so I can show it to you?"

**English Version (US Integrators / `r/PLC` & Robotics Community):**
> *"Hey [Name] — saw your work on [PLC integration / robotics cells] at [Company].*  
> *We built **Tridi** (`https://trytridi.com/#/simulations`), a browser-native MuJoCo physics & Sim-to-Real studio that turns P&ID/CAD layouts and human video into interactive 3D physical simulations, 50 Hz ONNX policies, and deterministic IEC 61131-3 ST / C code.*  
> *We're onboarding 3 system integrators / robotics teams this month to build a custom interactive 3D cell from one of your active blueprints in 48h so we can stress-test our workflow on real field specs. Open to a quick 10-min chat this week?"*

---

### Weekly Split of Responsibilities in the Team

| Member | Role in the Acquisition and Sales Plan (in parallel with product) | Measurable Weekly Goal |
| --- | --- | --- |
| **Ale (COO)** | Lead the sales *pipeline* (CRM in Notion/Sheet): pull a list of 50 integrators/week from **CSIA, Siemens Partners and industrial chambers (Venezuela, Mexico, Colombia, US)**, send the first contact and book discovery calls. | **30–50 prospects contacted/week → 5 calls booked/week.** |
| **Juan (CTO)** | Technical *"Build in Public"* posts on **Reddit (`r/PLC`, `r/robotics`), Discord (LeRobot, Unitree, PLC) and LinkedIn** showing short videos of the live product (`trytridi.com`), plus contact with industrial companies in the Crol network (Mexico) and Lara/Venezuela. | **2 technical posts/week in communities + technical support on key calls.** |
| **Pastor (CEO)** | Connect with robotics labs, Sim-to-Real professors/researchers, **MuJoCo / Unitree / LeRobot** communities, and lead the technical demo of physics and training on calls with robotics customers. | **10 contacts/week in robotics labs and startups + technical demos.** |
| **César (CIO/CTO)** | Turn the drawings/specs that the week's prospects send into quick interactive scenes inside the **Tridi Assembler (`#/assembler`)** in `< 48h` to close the pilot on the second call. | **Interactive prototype ready in `< 48h` for every qualified prospect.** |

---

## 6. Product-Market Fit (PMF) Metrics for the next 4 weeks

We will know we found repeatable traction in a vertical when:
1. **An integrator uses our 3D simulation in a real proposal in front of their end customer** to win an automation contract.
2. **At least 3 integrators or robotics teams hand us their own P&ID / CAD / URDF drawings** to load into Tridi and ask for recurring access.
3. **We close the first paid pilots ($300–$1,500)** that we can report as a traction update (*YC W27 Application Update*) before December 11.
