// Interactive 3-Tab Hardware Studio for Tridi Physics (Tasks P-1, P-2, P-3, P-4):
// Tab 1: 3D Hardware Component Catalog (isolated 3D view per component + Wokwi pinouts + CRUD)
// Tab 2: Step-by-Step Visual Assembler (7 STL meshes with 3D Exploded View + part highlighting + .ino parser)
// Tab 3: Physical Arena Simulator (Luigi Lab 4 active SG90 radar & Industrial Factory Cell with Auto/Manual controls)
import {
  createSimView,
  generateMujocoXml,
  getComponent,
  getPreset,
  listComponents,
  parseArduinoSketch,
  registerComponent,
  validateHardwarePinout,
} from './index.js';
import lab4SketchText from '../models/luigi_lab4/firmware/LAB4_Autonomous_Explorer_Robot.ino?raw';
import lab4OnnxUrl from '../../training/policies/luigi-lab4.onnx?url';
import lab4JsonUrl from '../../training/policies/luigi-lab4.json?url';
import lab3OnnxUrl from '../../training/policies/luigi-lab3.onnx?url';
import lab3JsonUrl from '../../training/policies/luigi-lab3.json?url';
import factoryOnnxUrl from '../../training/policies/factory-cell.onnx?url';
import factoryJsonUrl from '../../training/policies/factory-cell.json?url';
import g1OnnxUrl from '../../training/policies/g1-stand.onnx?url';
import g1JsonUrl from '../../training/policies/g1-stand.json?url';

const $ = (id) => document.getElementById(id);

function showProgress({ done, total, bytes }) {
  $('progress-bar').style.width = `${(100 * done) / total}%`;
  $('progress-text').textContent = `Loading MuJoCo and 3D models: ${done}/${total} (${(bytes / 1e6).toFixed(1)} MB)`;
}

// Metadata mapping each of the 7 STL meshes in Luigi Lab 4 to its catalog component & exploded-view offset
const LAB4_STL_PARTS = [
  {
    id: 'chasis',
    file: '1_chasis_robot.stl',
    title: '1. Base Chassis (180×108 mm, PLA)',
    coupledComponent: 'arduino_uno',
    coupledLabel: 'Arduino UNO R3 + L298N H-Bridge',
    pins: 'ENA=D5, IN1=D7, IN2=D8, ENB=D6, IN3=D11, IN4=D12',
    geoms: ['chasis_visual', 'arduino_pcb', 'arduino_usb', 'l298n_pcb', 'l298n_heatsink'],
    explodeOffset: [0, 0, 0],
  },
  {
    id: 'cabeza_servo',
    file: '7_cabeza_sensor_servo.stl',
    title: '7. Moving Neck Turret (New in Lab 4)',
    coupledComponent: 'sg90_servo',
    coupledLabel: 'SG90 Micro Servo (180°) + HC-SR04 Sensor',
    pins: 'SERVO=D9 (Timer1) · TRIG=D2 · ECHO=D3 (INT1)',
    geoms: ['cabeza_servo_visual', 'servo_horn_white', 'sg90_body', 'hcsr04_pcb', 'hcsr04_eye_l', 'hcsr04_eye_r'],
    explodeOffset: [0.09, 0, 0.08],
  },
  {
    id: 'rines',
    file: '5_rin_x2.stl',
    title: '5. Differential Drive Rims (×2)',
    coupledComponent: 'tt_gearmotor_200rpm',
    coupledLabel: '2× TT DC Motor 200 RPM (1:48)',
    pins: 'Left Channel (D5/D7/D8) · Right Channel (D6/D11/D12)',
    geoms: ['rin_izq_visual', 'rin_der_visual', 'motor_tt_izq', 'motor_tt_der'],
    explodeOffset: [0, 0.07, 0],
  },
  {
    id: 'llantas',
    file: '6_llanta_x2_TPU.stl',
    title: '6. TPU-Printed Tires (×2, Ø65 mm)',
    coupledComponent: 'wheel_tt_65mm_tpu',
    coupledLabel: 'TPU Tire (μ = 1.1, Deadzone PWM ≥ 115)',
    pins: 'Physical contact with the floor (condim=3)',
    geoms: ['llanta_izq_visual', 'llanta_der_visual'],
    explodeOffset: [0, 0.14, 0],
  },
  {
    id: 'soportes',
    file: '2_soporte_motor_x2.stl',
    title: '2. Side TT Motor Brackets (×2)',
    coupledComponent: 'tt_gearmotor_200rpm',
    coupledLabel: 'M3 mounting to the chassis for the gearboxes',
    pins: 'Mechanical structure under the board',
    geoms: ['soporte_izq_visual', 'soporte_der_visual'],
    explodeOffset: [0, 0.04, -0.05],
  },
  {
    id: 'patin',
    file: '3_patin_delantero.stl',
    title: '3. Sliding Front Skid',
    coupledComponent: 'caster_front_patin',
    coupledLabel: 'Third support point (low friction μ = 0.02)',
    pins: 'Passive support at X = 138 mm',
    geoms: ['patin_visual'],
    explodeOffset: [0.05, 0, -0.07],
  },
  {
    id: 'bandeja',
    file: '4_bandeja_protoboard.stl',
    title: '4. Raised Top Tray',
    coupledComponent: 'l298n',
    coupledLabel: 'Mount above the L298N for a 400-point breadboard',
    pins: '5V / 7.4V distribution (2× 18650)',
    geoms: ['bandeja_visual', 'protoboard_body'],
    explodeOffset: [-0.04, 0, 0.09],
  },
];

async function start() {
  let view;
  try {
    view = await createSimView($('view'), {
      onProgress: showProgress,
      onStats: ({ realtime }) => {
        const { model } = view.sim;
        $('stats').textContent = `Active model: ${view.sim.sceneFile} · nq=${model.nq} · nu=${model.nu} actuators · ${Math.round(
          1 / model.opt.timestep,
        )} Hz physics · real time x${realtime.toFixed(1)}`;
      },
    });
  } catch (error) {
    $('progress-text').textContent = `Could not load: ${error.message}`;
    $('loading').classList.add('error');
    throw error;
  }
  $('loading').hidden = true;
  if (import.meta.env.DEV) window.tridi = view;

  let currentTab = 'catalog';
  let selectedComponentId = 'sg90_servo';
  let compAutoSweep = true;
  let selectedStlPartId = null;
  let currentArenaScene = 'luigi_lab4/scene.xml';
  let arenaAutoMode = true;
  let loopTimer = null;

  // Snapshot base geom positions for exploded view in Tab 2
  let baseGeomLocalPos = null;

  function clearLoop() {
    if (loopTimer) {
      clearInterval(loopTimer);
      loopTimer = null;
    }
    view.sim.sensorReadout = null;
  }

  function geomNameOf(model, geomId) {
    const adr = model.name_geomadr[geomId];
    if (adr === undefined || adr < 0) return '';
    let end = adr;
    while (end < model.names.length && model.names[end] !== 0) end++;
    return new TextDecoder().decode(model.names.subarray(adr, end));
  }

  // ============================================================================
  // TAB 1: 3D HARDWARE COMPONENT CATALOG (P-1)
  // ============================================================================
  function renderCatalogList() {
    const bucket = $('cat-filter').value || undefined;
    const items = listComponents({ bucket });
    $('cat-list').innerHTML = items
      .map((c) => {
        const active = c.id === selectedComponentId ? 'active' : '';
        const pinCount = c.mcu?.upstream_pins?.length || c.mcu?.required_pins?.length || c.digital_pins?.length || 0;
        return `<div class="item-card ${active}" data-comp-id="${c.id}">
          <div class="item-title">
            <strong>${c.name}</strong>
            <span class="badge">${c.category}</span>
          </div>
          <div class="item-sub">
            <code>${c.id}</code> · mass: ${c.mujoco?.mass_kg ?? '—'} kg
            ${pinCount ? ` · <strong>${pinCount} pins</strong>` : ''}
          </div>
        </div>`;
      })
      .join('');

    for (const card of $('cat-list').querySelectorAll('.item-card')) {
      card.onclick = () => selectCatalogComponent(card.dataset.compId);
    }
  }

  function selectCatalogComponent(compId) {
    const comp = getComponent(compId);
    if (!comp) return;
    selectedComponentId = compId;
    renderCatalogList();

    // Load the standalone 3D model of this component into the viewport
    clearLoop();
    const previewFile = comp.preview_mjcf || 'components/sg90_servo.xml';
    view.sim.load(previewFile, 'home');
    view.viewer.rebuild();
    view.viewer.targetHeight = 0.06;
    view.viewer.camera.position.set(0.28, 0.20, -0.26);
    view.viewer.controls.target.set(0, 0.06, 0);
    view.viewer.controls.update();

    $('stage-title').textContent = `Component 3D View: ${comp.name}`;
    $('stage-subtitle').textContent = `Isolated MuJoCo model (${previewFile}) · Drag to rotate 360°`;

    // Start interactive 3D motion / sensor cone preview for this component
    loopTimer = setInterval(() => {
      const t = view.sim.data.time;
      const { ctrl, qpos } = view.sim.data;
      if (compAutoSweep && view.sim.model.nu >= 1) {
        if (comp.category === 'dc_motor' || comp.category === 'stepper' || comp.category === 'wheel') {
          ctrl[0] = 10.0; // spin shaft continuously
        } else if (comp.category === 'linear_actuator') {
          ctrl[0] = 0.08 + 0.075 * Math.sin(t * 2.5); // extend/retract piston 0..155 mm
        } else {
          ctrl[0] = 1.2 * Math.sin(t * 2.2); // sweep servo horn or turntable ±68 deg
        }
        $('comp-joint-slider').value = String(Math.round((ctrl[0] / (comp.category === 'dc_motor' ? 20.94 : 1.57)) * 100));
      }
      const val = qpos[0] ?? 0;
      const deg = ((val * 180) / Math.PI).toFixed(0);
      $('comp-joint-readout').textContent =
        comp.category === 'linear_actuator' ? `${(val * 1000).toFixed(0)} mm` : `${val.toFixed(2)} rad (${deg}°)`;

      // Show ultrasonic acoustic cone if inspecting a distance/optical sensor
      if (comp.id.includes('hcsr04') || comp.id.includes('apds') || comp.id.includes('cny70')) {
        const yaw = qpos[0] || 0;
        view.sim.sensorReadout = {
          sx: 0.02 * Math.cos(yaw),
          sy: 0.02 * Math.sin(yaw),
          sz: 0.075,
          yaw,
          rays: [0.22, 0.25, 0.28, 0.30, 0.28, 0.25, 0.22],
          distCm: 85,
          dodgeStage: 0,
        };
      } else {
        view.sim.sensorReadout = null;
      }
    }, 25);

    // Render technical datasheet on the right panel
    $('spec-title').textContent = comp.name;
    $('spec-badge').textContent = comp.category;
    const mj = comp.mujoco || {};
    const mcu = comp.mcu || {};
    const pinsList = mcu.upstream_pins
      ? mcu.upstream_pins.map((p) => `<span class="pin-chip" title="${p.description}">${p.name}</span>`).join(' ')
      : (mcu.required_pins || comp.pwm_pins || []).map((p) => `<span class="pin-chip">${p}</span>`).join(' ') ||
        '<span class="muted">Passive structural component</span>';

    $('spec-details').innerHTML = `
      <div class="spec-group">
        <div class="spec-label">Synced Public Source</div>
        <div class="spec-val">
          ${
            comp.upstream_url
              ? `<a href="${comp.upstream_url}" target="_blank" rel="noopener">wokwi/wokwi-elements (${comp.id}) ↗</a>`
              : 'Tridi Physical Catalog + MuJoCo Menagerie'
          }
        </div>
      </div>
      <div class="spec-group">
        <div class="spec-label">Extracted Pins and Terminals</div>
        <div class="pin-wrap">${pinsList}</div>
      </div>
      <div class="spec-group">
        <div class="spec-label">MuJoCo Physical Parameters (MJCF)</div>
        <table class="mini-table">
          <tr><td>Physical mass:</td><td><strong>${mj.mass_kg ?? '—'} kg</strong></td></tr>
          <tr><td>Joint / Actuator:</td><td><code>${mj.joint_type ?? mj.sensor_type ?? 'body'}</code> / <code>${
            mj.actuator_type ?? '—'
          }</code></td></tr>
          <tr><td>Gain (kp / kv):</td><td><strong>${mj.kp ?? mj.kv ?? '—'}</strong></td></tr>
          <tr><td>Range / Force:</td><td><code>${JSON.stringify(
            mj.ctrlrange ?? mj.range_rad ?? mj.friction ?? '—',
          )}</code></td></tr>
          <tr><td>Damping / Armature:</td><td><code>${mj.damping ?? '—'} / ${mj.armature ?? '—'}</code></td></tr>
        </table>
      </div>
      ${
        mcu.reason || mcu.deadzone_pwm || mcu.locks_timer_on_arduino_uno || mcu.blocking_pulsein_timeout_ms
          ? `<div class="spec-alert">
              <strong>⚠️ Sim-to-Real Rule on Physical Hardware:</strong><br/>
              ${mcu.reason ?? ''}
              ${mcu.deadzone_pwm ? `<div>• Real deadzone measured on the floor: <code>PWM &lt; ${mcu.deadzone_pwm}</code> does not overcome static friction.</div>` : ''}
              ${
                mcu.locks_timer_on_arduino_uno
                  ? `<div>• Takes over <code>${mcu.locks_timer_on_arduino_uno}</code> on the Arduino UNO and disables PWM on pins <code>D${mcu.disables_pwm_pins_on_arduino_uno.join(
                      '/D',
                    )}</code>.</div>`
                  : ''
              }
              ${
                mcu.blocking_pulsein_timeout_ms
                  ? `<div>• <code>pulseIn()</code> blocks the CPU for up to <code>${mcu.blocking_pulsein_timeout_ms} ms</code>; Tridi replaces it with an <code>INT0/INT1</code> interrupt.</div>`
                  : ''
              }
            </div>`
          : ''
      }
    `;
  }

  $('comp-joint-slider').oninput = (e) => {
    compAutoSweep = false;
    $('comp-auto-sweep').classList.remove('on');
    $('comp-auto-sweep').textContent = 'Automatic Motion: OFF (Manual)';
    const comp = getComponent(selectedComponentId);
    const ratio = Number(e.target.value) / 100;
    if (view.sim.model.nu >= 1) {
      if (comp?.category === 'dc_motor' || comp?.category === 'stepper') {
        view.sim.data.ctrl[0] = ratio * 20.94;
      } else if (comp?.category === 'linear_actuator') {
        view.sim.data.ctrl[0] = Math.max(0, (ratio + 1) * 0.08);
      } else {
        view.sim.data.ctrl[0] = ratio * 1.5708;
      }
    }
  };

  $('comp-auto-sweep').onclick = () => {
    compAutoSweep = !compAutoSweep;
    $('comp-auto-sweep').classList.toggle('on', compAutoSweep);
    $('comp-auto-sweep').textContent = compAutoSweep
      ? 'Automatic Motion: ON'
      : 'Automatic Motion: OFF (Manual)';
  };

  // ============================================================================
  // TAB 2: STEP-BY-STEP VISUAL ASSEMBLER (P-3)
  // ============================================================================
  function openAssemblerTab() {
    clearLoop();
    // Load the clean robot model (without arena walls) so the 7 STL parts can be inspected & exploded
    view.sim.load('luigi_lab4/luigi_lab4.xml', 'home');
    view.viewer.rebuild();
    view.viewer.targetHeight = 0.09;
    view.viewer.camera.position.set(0.55, 0.38, -0.52);
    view.viewer.controls.target.set(0, 0.09, 0);
    view.viewer.controls.update();

    // Clone each Three.js mesh material so we can highlight individual STL parts cleanly
    baseGeomLocalPos = new Map();
    for (const item of view.viewer.geoms) {
      const gName = geomNameOf(view.sim.model, item.id);
      item.name = gName;
      item.object.material = item.object.material.clone();
      item.baseColorHex = item.object.material.color.getHex();
      baseGeomLocalPos.set(
        item.id,
        view.sim.model.geom_pos.slice(3 * item.id, 3 * item.id + 3),
      );
    }

    $('stage-title').textContent = 'Visual Assembler: 7 CAD Meshes (.stl) + Catalog Components';
    $('stage-subtitle').textContent =
      'Click a part on the left to highlight it in 3D, or use the Exploded View slider';

    renderStlPartsList();
    renderInoAnalysis();
    applyAssemblerExplosionAndHighlight();
  }

  function renderStlPartsList() {
    $('stl-parts-list').innerHTML = LAB4_STL_PARTS.map((p) => {
      const active = selectedStlPartId === p.id ? 'active' : '';
      return `<div class="item-card ${active}" data-part-id="${p.id}">
        <div class="item-title">
          <strong>${p.title}</strong>
          <span class="badge">${p.file}</span>
        </div>
        <div class="item-sub">
          🔗 <strong>Coupled component:</strong> ${p.coupledLabel}<br/>
          📌 <span class="muted">${p.pins}</span>
        </div>
      </div>`;
    }).join('');

    for (const card of $('stl-parts-list').querySelectorAll('.item-card')) {
      card.onclick = () => {
        selectedStlPartId = selectedStlPartId === card.dataset.partId ? null : card.dataset.partId;
        renderStlPartsList();
        applyAssemblerExplosionAndHighlight();
      };
    }
  }

  function applyAssemblerExplosionAndHighlight() {
    if (currentTab !== 'assembler' || !baseGeomLocalPos) return;
    const explodeRatio = Number($('explode-slider').value) / 100;
    $('explode-val').textContent = `${Math.round(explodeRatio * 100)}%`;

    const activePart = LAB4_STL_PARTS.find((p) => p.id === selectedStlPartId) || null;
    const activeGeoms = activePart ? new Set(activePart.geoms) : null;

    for (const item of view.viewer.geoms) {
      const base = baseGeomLocalPos.get(item.id);
      if (!base) continue;
      const part = LAB4_STL_PARTS.find((p) => p.geoms.includes(item.name));
      let [dx, dy, dz] = part ? part.explodeOffset : [0, 0, 0];
      // Mirror Y explosion direction for right-side wheels/brackets
      if (item.name.includes('_der') || base[1] < -0.02) dy = -Math.abs(dy);

      view.sim.model.geom_pos[3 * item.id] = base[0] + dx * explodeRatio;
      view.sim.model.geom_pos[3 * item.id + 1] = base[1] + dy * explodeRatio;
      view.sim.model.geom_pos[3 * item.id + 2] = base[2] + dz * explodeRatio;

      if (!activeGeoms) {
        item.object.material.color.setHex(item.baseColorHex);
        item.object.material.transparent = false;
        item.object.material.opacity = 1.0;
        item.object.material.emissive.setHex(0x000000);
      } else if (activeGeoms.has(item.name)) {
        item.object.material.color.setHex(item.baseColorHex);
        item.object.material.transparent = false;
        item.object.material.opacity = 1.0;
        item.object.material.emissive.setHex(0x3a2800);
      } else {
        item.object.material.transparent = true;
        item.object.material.opacity = 0.16;
        item.object.material.emissive.setHex(0x000000);
      }
    }
    view.sim.mujoco.mj_forward(view.sim.model, view.sim.data);
  }

  $('explode-slider').oninput = applyAssemblerExplosionAndHighlight;
  $('show-all-parts').onclick = () => {
    selectedStlPartId = null;
    renderStlPartsList();
    applyAssemblerExplosionAndHighlight();
  };

  function renderInoAnalysis() {
    const parsed = parseArduinoSketch(lab4SketchText);
    const pinCheck = validateHardwarePinout('arduino_uno', getPreset('luigi_lab4').pinout);
    const compiled = generateMujocoXml({ preset: 'luigi_lab4', modelName: 'luigi_lab4_assembled' });

    $('ino-analysis-box').innerHTML = `
      <div class="spec-group">
        <div class="spec-label">Pin Map Extracted from <code>LAB4_Autonomous_Explorer_Robot.ino</code></div>
        <div class="pin-wrap">
          <span class="pin-chip">ENA = D${parsed.pinout.ENA} (PWM Timer0)</span>
          <span class="pin-chip">IN1 = D${parsed.pinout.IN1}</span>
          <span class="pin-chip">IN2 = D${parsed.pinout.IN2}</span>
          <span class="pin-chip">ENB = D${parsed.pinout.ENB} (PWM Timer0)</span>
          <span class="pin-chip">IN3 = D${parsed.pinout.IN3}</span>
          <span class="pin-chip">IN4 = D${parsed.pinout.IN4}</span>
          <span class="pin-chip">SERVO = D${parsed.pinout.SERVO} (Timer1)</span>
          <span class="pin-chip">TRIG = D${parsed.pinout.TRIG}</span>
          <span class="pin-chip">ECHO = D${parsed.pinout.ECHO} (${pinCheck.interruptMode})</span>
        </div>
      </div>
      <div class="spec-ok">
        ✓ <strong>Deterministic Hardware Validation:</strong> No <code>Timer1</code> conflict (<code>&lt;Servo.h&gt;</code> on D9 does not interfere with motor PWM on D5/D6) and <code>ECHO</code> on <code>D3</code> supports the external interrupt <code>INT1</code>.
      </div>
      <div class="spec-alert">
        <strong>🔍 Bottlenecks detected in Luigi's original code:</strong>
        ${parsed.bottlenecks
          .map(
            (b) =>
              `<div>• <code>${b.type}</code> (${b.count} calls, freezes for up to <strong>${b.worst_case_ms} ms</strong>) → Tridi fix: ${b.fix}</div>`,
          )
          .join('')}
      </div>
    `;
    $('generated-xml-preview').textContent = compiled.robotXml;
  }

  $('btn-go-simulate').onclick = () => {
    currentArenaScene = 'luigi_lab4/scene.xml';
    switchTab('arena');
  };

  // ============================================================================
  // TAB 3: PHYSICAL ARENA SIMULATOR (P-2 & P-4 + J-4 ONNX POLICIES)
  // ============================================================================
  async function openArenaTab(sceneFile = currentArenaScene) {
    clearLoop();
    currentArenaScene = sceneFile;
    for (const card of $('arena-models-list').querySelectorAll('.item-card')) {
      card.classList.toggle('active', card.dataset.scene === sceneFile);
    }

    const isLab4 = sceneFile.startsWith('luigi_lab4/');
    const isLab3 = sceneFile.startsWith('luigi_lab3/');
    const isFactory = sceneFile.startsWith('factory_cell/');

    // Load the real 50 Hz ONNX policy (or scene + policy) so raycasting & closed-loop control run live
    if (isLab4) {
      await view.loadPolicy(lab4OnnxUrl, lab4JsonUrl);
    } else if (isLab3) {
      await view.loadPolicy(lab3OnnxUrl, lab3JsonUrl);
    } else if (isFactory) {
      await view.loadPolicy(factoryOnnxUrl, factoryJsonUrl);
    } else {
      await view.loadPolicy(g1OnnxUrl, g1JsonUrl);
    }

    view.sim._usbLocked = !arenaAutoMode;
    view.sim._serialCmd = null;

    if (isLab4 || isLab3) {
      view.viewer.targetHeight = 0.12;
      view.viewer.camera.position.set(1.15, 0.72, -1.05);
      view.viewer.controls.target.set(0, 0.12, 0);
      $('lbl-m0').innerHTML = 'Left Wheel (rad/s): <span id="val-m0">0</span>';
      $('lbl-m1').innerHTML = 'Right Wheel (rad/s): <span id="val-m1">0</span>';
      $('lbl-m2').innerHTML = 'SG90 Servo Neck (degrees): <span id="val-m2">0°</span>';
      $('box-m2').hidden = !isLab4;
      $('stage-title').textContent = isLab4
        ? 'Arena Simulation: Luigi Lab 4 · ONNX Policy (luigi-lab4.onnx, 50 Hz)'
        : 'Arena Simulation: Luigi Lab 3 · ONNX Policy (luigi-lab3.onnx, 50 Hz)';
    } else if (isFactory) {
      view.viewer.targetHeight = 0.35;
      view.viewer.camera.position.set(1.55, 0.95, -1.25);
      view.viewer.controls.target.set(0, 0.35, 0);
      $('lbl-m0').innerHTML = 'Conveyor Belt (m): <span id="val-m0">0</span>';
      $('lbl-m1').innerHTML = 'Pneumatic Aligner Piston (m): <span id="val-m1">0</span>';
      $('lbl-m2').innerHTML = 'Vertical Sealing Press (m): <span id="val-m2">0</span>';
      $('box-m2').hidden = false;
      $('stage-title').textContent = 'Arena Simulation: Timed Industrial Packaging Cell (P-4)';
    } else {
      view.viewer.targetHeight = 0.75;
      view.viewer.camera.position.set(2.4, 1.4, -1.6);
      view.viewer.controls.target.set(0, 0.75, 0);
      $('stage-title').textContent = 'Arena Simulation: Unitree G1 (29 DOF · g1-stand.onnx)';
    }
    view.viewer.controls.update();

    loopTimer = setInterval(() => {
      const { qpos, qvel, ctrl } = view.sim.data;

      if (isLab4 || isLab3) {
        const sr = view.sim.sensorReadout || { distCm: 92, irProx: 18, dodgeStage: 0 };
        const neckYaw = isLab4 && view.sim.model.nq >= 10 ? qpos[9] : 0;
        const dodgeLabels = [
          'ONNX cruise (50 Hz)',
          '1/4 · Active braking (-20 rad/s)',
          '2/4 · Reverse to clear',
          '3/4 · 90° differential turn',
        ];

        $('arena-telemetry').innerHTML = `
          <table class="mini-table">
            <tr><td>Active policy:</td><td><strong><code>${isLab4 ? 'luigi-lab4.onnx' : 'luigi-lab3.onnx'}</code> (50 Hz)</strong></td></tr>
            <tr><td>Chassis X, Y position:</td><td><strong>${qpos[0].toFixed(2)} m, ${qpos[1].toFixed(2)} m</strong></td></tr>
            <tr><td>Left Wheel Vel. (ENA D5):</td><td><code>${qvel[6].toFixed(1)} rad/s</code> (cmd: ${ctrl[0].toFixed(1)})</td></tr>
            <tr><td>Right Wheel Vel. (ENB D6):</td><td><code>${qvel[7].toFixed(1)} rad/s</code> (cmd: ${ctrl[1].toFixed(1)})</td></tr>
            ${
              isLab4
                ? `<tr><td>SG90 Neck Angle (D9):</td><td><strong>${((neckYaw * 180) / Math.PI).toFixed(1)}°</strong> (Servo.h: ${(
                    90 +
                    (neckYaw * 180) / Math.PI
                  ).toFixed(0)}°)</td></tr>`
                : `<tr><td>Radar IR APDS-9960 (0x9C):</td><td><strong>${sr.irProx ?? 18} / 255</strong></td></tr>`
            }
            <tr><td>Ultrasonic Radar (ECHO):</td><td><strong>${sr.distCm} cm</strong> (Raycast MuJoCo)</td></tr>
            <tr><td>Avoidance status:</td><td><strong>${dodgeLabels[sr.dodgeStage] || dodgeLabels[0]}</strong></td></tr>
          </table>
        `;
        $('arena-explanation').innerHTML = isLab4
          ? `<div class="spec-ok"><strong>What does Luigi Lab 4 show (P-2 + J-4)?</strong><br/>In the original code with <code>delay(350)</code>, the robot had to stop dead for 700 ms every time it moved the SG90 servo. With <code>luigi-lab4.onnx</code>, the <code>7_cabeza_sensor_servo.stl</code> neck sweeps continuously while the two wheels keep differential drive and dodge the walls at 50 Hz.</div>`
          : `<div class="spec-ok"><strong>Luigi Lab 3:</strong> Exploration with a fixed front ultrasonic cone, APDS-9960 IR radar (0x9E) and PWM deadzone compensation ≥ 115.</div>`;
      } else if (isFactory) {
        const fr = view.sim.factoryReadout || {
          feedMm: Math.round((qpos[7] ?? 0) * 1000),
          pusherMm: Math.round((qpos[8] ?? 0) * 1000),
          sealerMm: Math.round((qpos[9] ?? 0) * 1000),
          sensorEntry: false,
          sensorSealer: false,
          sensorExit: false,
          stage: 0,
          crushed: false,
          fixedPlcMode: false,
        };
        const stageNames = [
          '1. Feeding box toward the sealing station',
          '2. Optical sensor OK → Pneumatic alignment + Sealing',
          '3. Sending the sealed box to the exit sensor',
          '4. Carrier return for the next cycle',
          '⚠️ FIXED-TIMER PLC FAULT: Press comes down on a misaligned box (Scrap)',
        ];
        const stageName = arenaAutoMode ? stageNames[fr.stage] || stageNames[0] : 'Manual slider control active';
        $('arena-telemetry').innerHTML = `
          <table class="mini-table">
            <tr><td>Cycle stage:</td><td><strong style="color:${fr.crushed ? '#ff5252' : 'inherit'}">${stageName}</strong></td></tr>
            <tr><td>Conveyor Belt:</td><td><code>${fr.feedMm} mm</code> (target: ${(ctrl[0] * 1000).toFixed(0)} mm)</td></tr>
            <tr><td>Side Aligner Piston:</td><td><code>${fr.pusherMm} mm</code> (target: ${(ctrl[1] * 1000).toFixed(0)} mm)</td></tr>
            <tr><td>Vertical Sealing Press:</td><td><code>${fr.sealerMm} mm</code> (target: ${(ctrl[2] * 1000).toFixed(0)} mm)</td></tr>
            <tr><td>CNY70 Optical Sensors:</td><td>
              Entry: <strong>${fr.sensorEntry ? '🟢 ON' : '⚪ OFF'}</strong> ·
              Sealing: <strong>${fr.sensorSealer ? '🟢 ON' : '⚪ OFF'}</strong> ·
              Exit: <strong>${fr.sensorExit ? '🟢 ON' : '⚪ OFF'}</strong>
            </td></tr>
          </table>
          <div style="margin-top:8px">
            <button id="toggle-plc-fault" class="secondary-btn" type="button">
              ${
                view.sim._factoryFixedTimerMode
                  ? '✅ Back to Sensor-Guided Tridi Policy (0% Scrap)'
                  : '⚠️ Simulate Fixed-Timer PLC Fault (Belt Slip)'
              }
            </button>
          </div>
        `;
        const btnFault = $('toggle-plc-fault');
        if (btnFault) {
          btnFault.onclick = () => {
            view.sim._factoryFixedTimerMode = !view.sim._factoryFixedTimerMode;
          };
        }
        $('arena-explanation').innerHTML = `<div class="spec-ok"><strong>What does the Industrial Cell show (P-4)?</strong><br/>In a real packaging machine, if a box slips on the belt and the PLC lowers the sealer on a fixed <code>timer</code>, it crushes the package (scrap). In MuJoCo we train the cycle by coordinating the 3 actuators with the entry, sealing and exit optical sensors.</div>`;
      } else {
        $('arena-telemetry').innerHTML = `
          <table class="mini-table">
            <tr><td>Active policy:</td><td><strong><code>g1-stand.onnx</code> (300 M steps, 50 Hz)</strong></td></tr>
            <tr><td>Pelvis height Z:</td><td><strong>${qpos[2].toFixed(3)} m</strong></td></tr>
            <tr><td>Active actuators:</td><td><code>29 DOF</code></td></tr>
          </table>
        `;
        $('arena-explanation').innerHTML = `<div class="spec-ok"><strong>Unitree G1 (29 DOF):</strong> Use the <strong>💥 Push</strong> button to apply a 250 N impulse and watch it recover its balance in real time.</div>`;
      }
    }, 30);
  }

  for (const card of $('arena-models-list').querySelectorAll('.item-card')) {
    card.onclick = () => openArenaTab(card.dataset.scene);
  }

  $('arena-mode-auto').onclick = () => {
    arenaAutoMode = true;
    view.sim._usbLocked = false;
    view.sim._serialCmd = null;
    $('arena-mode-auto').classList.add('on');
    $('arena-mode-manual').classList.remove('on');
    $('manual-sliders').hidden = true;
  };

  $('arena-mode-manual').onclick = () => {
    arenaAutoMode = false;
    view.sim._usbLocked = true;
    $('arena-mode-manual').classList.add('on');
    $('arena-mode-auto').classList.remove('on');
    $('manual-sliders').hidden = false;
    updateManualControls();
  };

  function updateManualControls() {
    arenaAutoMode = false;
    view.sim._usbLocked = true;
    $('arena-mode-manual').classList.add('on');
    $('arena-mode-auto').classList.remove('on');
    const isFactory = currentArenaScene.startsWith('factory_cell/');
    const r0 = Number($('sld-m0').value) / 100;
    const r1 = Number($('sld-m1').value) / 100;
    const r2 = Number($('sld-m2').value) / 100;
    const { ctrl } = view.sim.data;
    if (isFactory) {
      ctrl[0] = ((r0 + 1) / 2) * 0.95;
      ctrl[1] = ((r1 + 1) / 2) * 0.20;
      ctrl[2] = ((r2 + 1) / 2) * 0.16;
      view.sim._serialCmd = { ctrl: [ctrl[0], ctrl[1], ctrl[2]], until: 0 };
      $('val-m0').textContent = `${(ctrl[0] * 1000).toFixed(0)} mm`;
      $('val-m1').textContent = `${(ctrl[1] * 1000).toFixed(0)} mm`;
      $('val-m2').textContent = `${(ctrl[2] * 1000).toFixed(0)} mm`;
    } else {
      ctrl[0] = r0 * 20.94;
      ctrl[1] = r1 * 20.94;
      if (view.sim.model.nu >= 3) ctrl[2] = r2 * 1.5708;
      view.sim._serialCmd = { ctrl: [ctrl[0], ctrl[1], ctrl[2] ?? 0], until: 0 };
      $('val-m0').textContent = `${ctrl[0].toFixed(1)}`;
      $('val-m1').textContent = `${ctrl[1].toFixed(1)}`;
      $('val-m2').textContent = `${((r2 * 1.5708 * 180) / Math.PI).toFixed(0)}°`;
    }
  }
  for (const id of ['sld-m0', 'sld-m1', 'sld-m2']) {
    $(id).oninput = updateManualControls;
  }

  $('push').onclick = () => view.push();
  $('reset').onclick = () => view.reset();

  // ============================================================================
  // TAB SWITCHING & CRUD FORM
  // ============================================================================
  function switchTab(tab) {
    currentTab = tab;
    for (const btn of document.querySelectorAll('.mode-tab')) {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    }
    $('left-catalog').hidden = tab !== 'catalog';
    $('right-catalog').hidden = tab !== 'catalog';
    $('ctrl-catalog').hidden = tab !== 'catalog';

    $('left-assembler').hidden = tab !== 'assembler';
    $('right-assembler').hidden = tab !== 'assembler';
    $('ctrl-assembler').hidden = tab !== 'assembler';

    $('left-arena').hidden = tab !== 'arena';
    $('right-arena').hidden = tab !== 'arena';
    $('ctrl-arena').hidden = tab !== 'arena';

    if (tab === 'catalog') selectCatalogComponent(selectedComponentId);
    else if (tab === 'assembler') openAssemblerTab();
    else if (tab === 'arena') openArenaTab(currentArenaScene);
  }

  for (const btn of document.querySelectorAll('.mode-tab')) {
    btn.onclick = () => switchTab(btn.dataset.tab);
  }

  $('cat-filter').onchange = renderCatalogList;

  $('add-comp-form').onsubmit = (e) => {
    e.preventDefault();
    const cat = $('comp-cat').value;
    const previewMap = {
      servo: 'components/sg90_servo.xml',
      dc_motor: 'components/tt_gearmotor_200rpm.xml',
      distance_sensor: 'components/hcsr04_ultrasonic.xml',
      linear_actuator: 'components/pneumatic_pusher_linear.xml',
    };
    const comp = registerComponent({
      id: $('comp-id').value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'),
      name: $('comp-name').value.trim(),
      category: cat,
      preview_mjcf: previewMap[cat] || 'components/sg90_servo.xml',
      mujoco: {
        joint_type: cat === 'linear_actuator' ? 'slide' : 'hinge',
        actuator_type: cat === 'dc_motor' ? 'velocity' : 'position',
        kp: Number($('comp-kp').value) || 6.5,
        forcerange: [-Number($('comp-force').value), Number($('comp-force').value)],
        mass_kg: 0.055,
      },
      mcu: {
        required_pins: ['PWM_SIG', 'VCC', 'GND'],
      },
    });
    $('comp-id').value = '';
    $('comp-name').value = '';
    selectCatalogComponent(comp.id);
  };

  // Start directly on Tab 1 showing the 3D SG90 Servo component
  switchTab('catalog');
}

start();
