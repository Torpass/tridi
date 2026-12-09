/*
  LABORATORY III - Gesture-controlled explorer robot
  Single robot program - Arduino UNO
  Authors: Luigi D'Aquaro / Jorge Younes

  The APDS-9960 gesture sensor sits at the front, above the HC-SR04, facing forward.
  The operator stands FACING the robot and moves a hand 5-15 cm in front of the sensor:
    hand up                    -> the robot moves toward you for 1.5 s (starts when you pull your hand away)
    hand down                  -> backs up for 1 s
    hand to YOUR right         -> turns to your right (its left) for 0.45 s
    hand to YOUR left          -> turns to your left (its right) for 0.45 s
    hand closer, then away     -> stop

  The hand making the gesture ends up in front of the HC-SR04. That is why "forward" waits up to 2 s for
  the distance to go back above 20 cm; if it does not clear, it is treated as an obstacle and the robot backs up.

  Real-time control cycle (loop):
    1) SENSE   : reads the gesture (APDS-9960) and measures the distance ahead (HC-SR04)
    2) PROCESS : if there is an obstacle closer than 20 cm, ignores "forward" and backs up (closed loop)
    3) ACT     : drives the motors through the L298N H-bridge

  Library: "SparkFun APDS9960 RGB and Gesture Sensor" (Library Manager).
  If apds.init() fails with a clone module: open SparkFun_APDS9960.h and change
  "#define APDS9960_ID_2 0x9C" to "#define APDS9960_ID_2 0xA8".

  Wiring
  ------
  L298N    ENA -> D5 (PWM)   IN1 -> D7   IN2 -> D8     (LEFT motor on OUT1/OUT2)
           ENB -> D6 (PWM)   IN3 -> D9   IN4 -> D10    (RIGHT motor on OUT3/OUT4)
           (remove the ENA and ENB jumpers)   +12V -> battery +   GND -> common GND
  HC-SR04  TRIG -> A0   ECHO -> A1   VCC -> 5V rail   GND -> GND rail
  APDS-9960 VCC -> 3.3V rail (NEVER 5V)   GND -> GND rail   SDA -> A4   SCL -> A5
  Breadboard: 5V rail from the Arduino 5V pin, 3.3V rail from the 3.3V pin, common GND.
  2S battery (7.4 V) -> Arduino VIN and L298N +12V.
*/

#include <Wire.h>
#include <SparkFun_APDS9960.h>

// ------------------------- Pins -------------------------
const uint8_t ENA = 5, IN1 = 7, IN2 = 8;    // left motor
const uint8_t ENB = 6, IN3 = 9, IN4 = 10;   // right motor
const uint8_t TRIG = A0, ECHO = A1;
const uint8_t LED_SEGURIDAD = 13;

SparkFun_APDS9960 apds;

// ------------------------- Settings -------------------------
const int DIST_PELIGRO = 20;              // cm: below this, "forward" is ignored and the robot backs up
const uint8_t PWM_AVANCE = 190;           // ~5-6 V at the motors with a 2S battery
const uint8_t PWM_GIRO   = 160;
const uint8_t PWM_RETRO  = 150;
const unsigned long T_AVANCE = 1500;      // ms each command lasts
const unsigned long T_RETRO  = 1000;
const unsigned long T_GIRO   = 450;
const unsigned long T_ESCAPE = 400;       // ms of backing up when an obstacle is found
const unsigned long T_ESPERA_MANO = 2000; // max ms waiting for the operator to pull the hand away
const unsigned long PERIODO_US = 60;      // ms between HC-SR04 measurements
const bool INVERTIR_IZQ = false;          // change if a motor spins backwards
const bool INVERTIR_DER = false;

// Directions as seen by the operator, facing the robot. Since the robot faces you, your right is
// its left. If testing gives a different movement, reassign each direction here:
const char GESTO_UP = 'F', GESTO_DOWN = 'B', GESTO_LEFT = 'R', GESTO_RIGHT = 'L';

// ------------------------- State -------------------------
char comando = 'S';                 // F, B, L, R or S
unsigned long tFinComando = 0;
bool esperandoMano = false;         // "forward" gesture received, waiting for the hand to be pulled away
unsigned long tLimiteMano = 0;
int distancia = 999;
int lecturas[3] = {999, 999, 999};
unsigned long tUltimaMedida = 0;
bool seguridad = false;

// =========================================================
void setup() {
  Serial.begin(9600);
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(ENB, OUTPUT); pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  pinMode(LED_SEGURIDAD, OUTPUT);
  detener();

  if (apds.init() && apds.enableGestureSensor(false)) {
    Serial.println(F("Robot ready. Wave your hand over the APDS-9960."));
  } else {
    Serial.println(F("Warning: APDS-9960 disconnected, USB Serial mode active"));
    // while (true) { digitalWrite(LED_SEGURIDAD, !digitalRead(LED_SEGURIDAD)); delay(150); }
  }
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == 'F' || c == 'B' || c == 'L' || c == 'R' || c == 'S') {
      esperandoMano = false;
      seguridad = false;
      fijarComando(c, c == 'S' ? 0 : duracion(c));
    }
  }
  // ---------- 1. SENSE ----------
  if (apds.isGestureAvailable()) {
    detener();                       // reading the gesture lasts while the hand passes: the robot waits still
    leerGesto();
  }
  if (millis() - tUltimaMedida >= PERIODO_US) {
    tUltimaMedida = millis();
    distancia = medirDistanciaFiltrada();
  }

  // ---------- 2. PROCESS ----------
  if (comando != 'S' && millis() >= tFinComando) {
    comando = 'S';                   // the movement time is over
    seguridad = false;
  }
  if (esperandoMano) {
    if (distancia >= DIST_PELIGRO) {             // the hand is gone: start
      esperandoMano = false;
      fijarComando('F', T_AVANCE);
    } else if (millis() > tLimiteMano) {         // something is still in front: it is an obstacle
      esperandoMano = false;
      fijarComando('B', T_ESCAPE);
      seguridad = true;
      Serial.println(F("Obstacle when moving forward: gesture ignored, backing up"));
    }
  }
  if (comando == 'F' && distancia < DIST_PELIGRO) {
    fijarComando('B', T_ESCAPE);     // closed loop: ignores the gesture and backs up
    seguridad = true;
    Serial.println(F("Obstacle: gesture ignored, backing up"));
  }

  // ---------- 3. ACT ----------
  ejecutar(comando);
  digitalWrite(LED_SEGURIDAD, seguridad);
  depurar();
}

// =========================================================
void leerGesto() {
  switch (apds.readGesture()) {
    case DIR_UP:    aplicarGesto(GESTO_UP);    break;
    case DIR_DOWN:  aplicarGesto(GESTO_DOWN);  break;
    case DIR_LEFT:  aplicarGesto(GESTO_LEFT);  break;
    case DIR_RIGHT: aplicarGesto(GESTO_RIGHT); break;
    case DIR_NEAR:
    case DIR_FAR:   aplicarGesto('S'); break;
    default: return;
  }
  seguridad = false;
}

void aplicarGesto(char c) {
  Serial.print(F("Gesto -> ")); Serial.println(c);
  esperandoMano = false;
  if (c == 'F') {
    // Do not start yet: the hand is in front of the HC-SR04. Old readings are discarded
    // to require new measurements before deciding.
    comando = 'S';
    esperandoMano = true;
    tLimiteMano = millis() + T_ESPERA_MANO;
    lecturas[0] = lecturas[1] = lecturas[2] = 0;
    distancia = 0;
  } else if (c == 'S') {
    fijarComando('S', 0);
  } else {
    fijarComando(c, duracion(c));
  }
}

unsigned long duracion(char c) {
  if (c == 'F') return T_AVANCE;
  if (c == 'B') return T_RETRO;
  return T_GIRO;
}

void fijarComando(char c, unsigned long ms) {
  comando = c;
  tFinComando = millis() + ms;
}

int medirDistanciaCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long t = pulseIn(ECHO, HIGH, 25000UL);   // 25 ms ~ 4 m
  if (t == 0) return 999;                            // no echo = path is clear
  return t / 58;                                     // us -> cm
}

// Median of the last 3 readings: removes false spikes from motor noise
int medirDistanciaFiltrada() {
  lecturas[0] = lecturas[1];
  lecturas[1] = lecturas[2];
  lecturas[2] = medirDistanciaCm();
  int a = lecturas[0], b = lecturas[1], c = lecturas[2];
  if ((a <= b && b <= c) || (c <= b && b <= a)) return b;
  if ((b <= a && a <= c) || (c <= a && a <= b)) return a;
  return c;
}

void ejecutar(char c) {
  switch (c) {
    case 'F': motorIzq(PWM_AVANCE);  motorDer(PWM_AVANCE);  break;
    case 'B': motorIzq(-PWM_RETRO);  motorDer(-PWM_RETRO);  break;
    case 'L': motorIzq(-PWM_GIRO);   motorDer(PWM_GIRO);    break;   // turn in place
    case 'R': motorIzq(PWM_GIRO);    motorDer(-PWM_GIRO);   break;
    default:  detener();                                     break;
  }
}

void motor(uint8_t en, uint8_t a, uint8_t b, int v, bool invertir) {
  if (invertir) v = -v;
  digitalWrite(a, v > 0);
  digitalWrite(b, v < 0);
  analogWrite(en, abs(v));
}
void motorIzq(int v) { motor(ENA, IN1, IN2, v, INVERTIR_IZQ); }
void motorDer(int v) { motor(ENB, IN3, IN4, v, INVERTIR_DER); }
void detener() { motorIzq(0); motorDer(0); }

void depurar() {
  static unsigned long t = 0;
  if (millis() - t < 250) return;
  t = millis();
  Serial.print(F("Dist: "));      Serial.print(distancia);
  Serial.print(F(" cm | Accion: ")); Serial.print(comando);
  if (esperandoMano) Serial.print(F(" | waiting for you to pull your hand away"));
  Serial.println(seguridad ? F(" | SEGURIDAD") : F(""));
}
