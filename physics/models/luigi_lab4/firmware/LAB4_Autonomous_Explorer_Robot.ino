/*
  ============================================================
   LABORATORY IV - AUTONOMOUS EXPLORER ROBOT WITH ACTIVE SCANNING
   Members: Jorge Younes - Luigi D'Aquaro
  ============================================================

  COMPONENTS
   - Arduino UNO
   - HC-SR04 ultrasonic sensor mounted on an SG90 servo ("neck")
   - L298N H-bridge + 2 DC motors with wheels + 1 caster wheel
   - Battery holder (2 x 18650 = 7.4 V) for the L298N

  WIRING
   Servo SG90   : signal -> pin 9 (PWM) | + -> L298N 5V (or a 5 V supply) | - -> GND
   HC-SR04      : VCC -> 5V | TRIG -> pin 2 | ECHO -> pin 3 | GND -> GND
   L298N        : ENA -> pin 5 (PWM) | IN1 -> pin 7 | IN2 -> pin 8   (LEFT motor, output OUT1/OUT2)
                  ENB -> pin 6 (PWM) | IN3 -> pin 11 | IN4 -> pin 12 (RIGHT motor, output OUT3/OUT4)
                  12V -> batteries + | GND -> batteries - and Arduino GND (common ground)
   Important: remove the ENA and ENB jumpers on the L298N so the speed can be controlled.
   Note: the Servo library uses Timer1, which disables PWM on pins 9 and 10;
   that is why the motors use pins 5 and 6.

  LOGIC (Part II of the lab)
   1. Perception : the servo looks ahead (90°) and measures the distance.
   2. Decision   : if the front is clear (>= 20 cm) it moves forward.
                   If it is blocked (< 20 cm): it stops, looks right (0°)
                   and left (180°), compares and turns toward the side with more space.
                   If both sides are blocked, it backs up and turns around.
   3. Action     : drives the motors according to the decision and starts again.

  Open the Serial Monitor at 9600 baud to see the measurements and decisions.
*/

#include <Servo.h>

// ---------------- Pins ----------------
const int PIN_SERVO = 9;
const int PIN_TRIG  = 2;
const int PIN_ECHO  = 3;
const int ENA = 5, IN1 = 7, IN2 = 8;     // left motor
const int ENB = 6, IN3 = 11, IN4 = 12;   // right motor

// ---------------- Navigation parameters (adjustable) ----------------
const int DIST_BLOQUEO   = 20;    // cm: front is blocked below this distance
const int DIST_PRECAUCION = 35;   // cm: between 20 and 35 cm it moves forward more slowly
const int VEL_AVANCE     = 170;   // PWM 0-255
const int VEL_LENTA      = 120;
const int VEL_GIRO       = 170;
const int TIEMPO_GIRO_90 = 450;   // ms it takes to turn about 90° (calibrate on the floor)
const int TIEMPO_RETRO   = 350;   // ms of backing up before turning

// ---------------- Neck angles ----------------
// If asking for 0° makes the sensor look LEFT instead of right, swap these two values.
const int ANG_DERECHA  = 0;
const int ANG_FRENTE   = 90;
const int ANG_IZQUIERDA = 180;
const int ESPERA_SERVO = 350;     // ms for the servo to arrive and settle before measuring

// ---------------- Spin direction of each motor ----------------
// If a wheel spins backwards, change its value to true (avoids rewiring).
const bool INVERTIR_IZQ = false;
const bool INVERTIR_DER = false;

Servo cuello;

// ============================================================
//  PERCEPTION: measuring with the HC-SR04
// ============================================================
// One reading: sends a 10 µs pulse and measures the echo. Returns cm (400 if there is no echo).
long medirUnaVez() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);

  long t = pulseIn(PIN_ECHO, HIGH, 25000UL);   // max 25 ms (≈ 4 m)
  if (t == 0) return 400;                       // no echo: nothing nearby
  return (long)(t * 0.0343 / 2.0);              // d = t · v_sound / 2
}

// Three readings, keeps the middle one (median): removes isolated bad readings.
long medirDistancia() {
  long a = medirUnaVez(); delay(10);
  long b = medirUnaVez(); delay(10);
  long c = medirUnaVez();
  if ((a <= b && b <= c) || (c <= b && b <= a)) return b;
  if ((b <= a && a <= c) || (c <= a && a <= b)) return a;
  return c;
}

// Turns the neck to an angle, waits and measures
long mirar(int angulo) {
  cuello.write(angulo);
  delay(ESPERA_SERVO);
  return medirDistancia();
}

// ============================================================
//  ACTION: motor control with the L298N
// ============================================================
void motor(int pinEN, int pinA, int pinB, int velocidad, bool invertir) {
  // velocidad (speed): -255 (backward) ... 0 (stopped) ... 255 (forward)
  if (invertir) velocidad = -velocidad;
  if (velocidad > 0) {
    digitalWrite(pinA, HIGH); digitalWrite(pinB, LOW);
  } else if (velocidad < 0) {
    digitalWrite(pinA, LOW);  digitalWrite(pinB, HIGH);
  } else {
    digitalWrite(pinA, LOW);  digitalWrite(pinB, LOW);
  }
  analogWrite(pinEN, constrain(abs(velocidad), 0, 255));
}

void mover(int velIzq, int velDer) {
  motor(ENA, IN1, IN2, velIzq, INVERTIR_IZQ);
  motor(ENB, IN3, IN4, velDer, INVERTIR_DER);
}

void avanzar(int v)       { mover(v, v); }
void retroceder(int v)    { mover(-v, -v); }
void detener()            { mover(0, 0); }
void girarIzquierda(int v){ mover(-v, v); }   // turn in place
void girarDerecha(int v)  { mover(v, -v); }

// ============================================================
//  PROCESSING: what to do when the front is blocked
// ============================================================
void buscarRuta() {
  detener();
  Serial.println(F(">> Front blocked. Stopping and scanning..."));

  long dDer = mirar(ANG_DERECHA);
  long dIzq = mirar(ANG_IZQUIERDA);
  cuello.write(ANG_FRENTE);                    // looks ahead again

  Serial.print(F("   Right = "));   Serial.print(dDer);
  Serial.print(F(" cm | Left = ")); Serial.print(dIzq);
  Serial.println(F(" cm"));

  if (dDer < DIST_BLOQUEO && dIzq < DIST_BLOQUEO) {
    // Dead end: back up and turn around
    Serial.println(F("   Decision: both sides blocked -> back up and turn around"));
    retroceder(VEL_AVANCE);
    delay(TIEMPO_RETRO);
    girarDerecha(VEL_GIRO);
    delay(2 * TIEMPO_GIRO_90);
  } else if (dIzq > dDer) {
    Serial.println(F("   Decision: turn LEFT (more free space)"));
    girarIzquierda(VEL_GIRO);
    delay(TIEMPO_GIRO_90);
  } else {
    Serial.println(F("   Decision: turn RIGHT (more free space)"));
    girarDerecha(VEL_GIRO);
    delay(TIEMPO_GIRO_90);
  }
  detener();
  delay(ESPERA_SERVO);                         // the neck finishes returning to the front
}

// ============================================================
//  SETUP
// ============================================================
void setup() {
  Serial.begin(9600);

  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(ENB, OUTPUT); pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  detener();

  cuello.write(ANG_FRENTE);    // 90° before attach(): starts looking ahead with no jump
  cuello.attach(PIN_SERVO);

  Serial.println(F("=== LAB IV: Autonomous explorer robot ==="));
  Serial.println(F("Starting in 3 s... put the robot on the floor."));
  delay(3000);
}

// ============================================================
//  LOOP: sense -> process -> act
// ============================================================
void loop() {
  // 1) SENSE: look ahead and measure
  cuello.write(ANG_FRENTE);
  long dFrente = medirDistancia();

  Serial.print(F("Front = "));
  Serial.print(dFrente);
  Serial.print(F(" cm -> "));

  // 2) PROCESS and 3) ACT
  if (dFrente < DIST_BLOQUEO) {
    Serial.println(F("BLOCKED"));
    buscarRuta();
  } else if (dFrente < DIST_PRECAUCION) {
    Serial.println(F("caution, moving forward slowly"));
    avanzar(VEL_LENTA);
  } else {
    Serial.println(F("clear, moving forward"));
    avanzar(VEL_AVANCE);
  }

  delay(60);   // the HC-SR04 needs ~60 ms between measurements to avoid old echoes
}
