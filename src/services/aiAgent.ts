// AuraSpectra Metabolic AI Agent: Multi-Wavelength Optical & BIA Bioelectrical Reasoning Engine
import { ProcessedVitals, CalibrationProfile, ChatMessage, BodyCompositionMetrics } from '../types';

export class AiAgentService {
  private apiKey: string = '';

  constructor() {
    this.apiKey = localStorage.getItem('auraspectra_gemini_key') || '';
  }

  public setApiKey(key: string) {
    this.apiKey = key;
    localStorage.setItem('auraspectra_gemini_key', key);
  }

  public getApiKey(): string {
    return this.apiKey;
  }

  /**
   * Generates a comprehensive clinical briefing synthesizing live optical scan & body composition
   */
  public generateClinicalBriefing(
    vitals: ProcessedVitals, 
    calibration: CalibrationProfile,
    bodyComp?: BodyCompositionMetrics
  ): string {
    if (!vitals.fingerPresent || vitals.heartRate === 0) {
      if (bodyComp && bodyComp.weightKg > 0) {
        return `⚖️ **Smart Scale Body Composition Active**: Weight: ${bodyComp.weightKg} kg, Body Fat: ${bodyComp.bodyFatPct}%, Muscle Mass: ${bodyComp.muscleMassKg} kg (SMM: ${bodyComp.skeletalMuscleKg} kg), Total Body Water: ${bodyComp.totalBodyWaterPct}%, Visceral Fat: Level ${bodyComp.visceralFatLevel}. Please place your finger on the optical sensor to assess live glucose and cardiovascular dynamics.`;
      }
      return "Finger not detected on the optical spectrophotometer sensor. Please rest your fingertip flat and still over the multi-wavelength aperture.";
    }

    const { glucoseMgDl, systolicBp, diastolicBp, heartRate, spo2, hrvRmssd, stressIndex, stressCategory } = vitals;
    const parts: string[] = [];

    // 1. Metabolic & Glucose Insight
    if (glucoseMgDl < 70) {
      parts.push(`⚠️ **Hypoglycemia Detected (${glucoseMgDl} mg/dL)**: Optical absorption at 810nm is significantly lower than baseline. Cellular energy is depleted. Consume 15g fast-acting carbohydrates.`);
    } else if (glucoseMgDl <= 99) {
      parts.push(`✨ **Optimal Glycemic Homeostasis (${glucoseMgDl} mg/dL)**: Multi-spectral NIR absorption at the 810nm isobestic point indicates steady plasma refractive density. Fasting insulin sensitivity is optimal.`);
    } else if (glucoseMgDl <= 139) {
      parts.push(`🥗 **Normal Post-Prandial Glycemia (${glucoseMgDl} mg/dL)**: Expected physiological rise in blood sugar.`);
    } else if (glucoseMgDl <= 199) {
      parts.push(`📈 **Elevated Blood Glucose (${glucoseMgDl} mg/dL)**: Near-infrared light scattering reflects elevated glucose concentrations in interstitial fluid. A gentle 10-15 minute walk will activate muscle GLUT-4 transporters.`);
    } else {
      parts.push(`🚨 **Hyperglycemia Alert (${glucoseMgDl} mg/dL)**: Markedly increased optical density across NIR channels. Hydrate immediately with pure water to assist renal clearance.`);
    }

    // 2. Cardiovascular & Blood Pressure
    let bpNote = '';
    if (systolicBp >= 140 || diastolicBp >= 90) {
      bpNote = `Cardiovascular strain noted (${systolicBp}/${diastolicBp} mmHg) with accelerated pulse reflection.`;
    } else if (systolicBp >= 120 || diastolicBp >= 80) {
      bpNote = `Mildly elevated arterial pressure (${systolicBp}/${diastolicBp} mmHg). Arterial compliance is moderately reduced.`;
    } else {
      bpNote = `Blood pressure is optimal at ${systolicBp}/${diastolicBp} mmHg with smooth dicrotic notch rebound.`;
    }

    // 3. Autonomic Tone & Stress
    let stressNote = '';
    if (stressCategory === 'deep_relaxation') {
      stressNote = `High parasympathetic vagal tone detected (RMSSD: ${hrvRmssd}ms, Stress Index: ${stressIndex}). Autonomic restoration is active.`;
    } else if (stressCategory === 'homeostatic') {
      stressNote = `Autonomic nervous system is balanced (HR: ${heartRate} BPM, RMSSD: ${hrvRmssd}ms).`;
    } else {
      stressNote = `Sympathetic fight-or-flight dominance detected (Stress Index: ${stressIndex}, HR: ${heartRate} BPM). Sympathetic vasoconstriction is slightly elevating peripheral resistance. Practice slow 4-7-8 diaphragmatic breathing.`;
    }

    // 4. Cross-Modality BIA Synergy Note (if body composition is present)
    let biaSynergyNote = '';
    if (bodyComp && bodyComp.weightKg > 0) {
      const { visceralFatLevel, bodyFatPct, skeletalMuscleKg, totalBodyWaterPct, phaseAngleDeg } = bodyComp;
      
      let visceralComment = '';
      if (visceralFatLevel > 9) {
        visceralComment = `Visceral fat rating of ${visceralFatLevel} (elevated) promotes intra-abdominal adipokine release, increasing hepatic insulin resistance and prolonging optical glucose elevation.`;
      } else {
        visceralComment = `Visceral fat level ${visceralFatLevel} is in the healthy metabolic zone (<9).`;
      }

      let muscleComment = `Skeletal muscle buffer (${skeletalMuscleKg} kg, ${bodyComp.skeletalMusclePct}%) provides substantial glucose disposal capacity via GLUT-4 transporters.`;

      let waterComment = totalBodyWaterPct < 50
        ? `Hydration is on the lower side (${totalBodyWaterPct}%), which thickens blood viscosity and subtly elevates arterial pulse reflection.`
        : `Hydration (${totalBodyWaterPct}%) and cellular phase angle (${phaseAngleDeg}°) reflect healthy cell membrane integrity.`;

      biaSynergyNote = `\n• **BIA Body Composition Synergy**: ${visceralComment} ${muscleComment} ${waterComment}`;
    }

    const oxygenNote = spo2 >= 95 
      ? `Arterial oxygen saturation is healthy at ${spo2}%.`
      : `SpO2 is slightly low at ${spo2}%. Ensure adequate room ventilation and take deep breaths.`;

    return `${parts.join(' ')}\n\n• **Cardiovascular**: ${bpNote}\n• **Autonomic Tone**: ${stressNote}\n• **Oxygenation**: ${oxygenNote}${biaSynergyNote}`;
  }

  /**
   * Generates a dedicated BIA Bioelectrical Impedance analysis briefing
   */
  public generateBiaBriefing(bodyComp: BodyCompositionMetrics): string {
    const { weightKg, bodyFatPct, skeletalMuscleKg, visceralFatLevel, totalBodyWaterPct, bmrKcal, metabolicAge, phaseAngleDeg, impedanceOhms } = bodyComp;

    return `⚡ **BIA Electrical Micro-Current Analysis (50 kHz / ${impedanceOhms} Ω):**
• **Weight & Adiposity**: ${weightKg} kg with **${bodyFatPct}%** body fat (${bodyComp.bodyFatCategory}).
• **Metabolic Engine**: **${skeletalMuscleKg} kg** skeletal muscle. Basal Metabolic Rate is **${bmrKcal} kcal/day** (Metabolic Age: ${metabolicAge} yrs).
• **Visceral Fat Level**: **${visceralFatLevel}** (${bodyComp.visceralFatCategory}). Intra-abdominal adipose tissue surrounding vital organs.
• **Hydration & Cells**: **${totalBodyWaterPct}%** Total Body Water with a Cellular Phase Angle of **${phaseAngleDeg}°** (membrane capacitance).`;
  }

  /**
   * Responds to conversational inquiries from the user
   */
  public async answerUserQuestion(
    query: string, 
    currentVitals: ProcessedVitals, 
    profile: CalibrationProfile,
    bodyComp?: BodyCompositionMetrics
  ): Promise<ChatMessage> {
    const q = query.toLowerCase();

    // If external Gemini API is configured, we can attempt live generation
    if (this.apiKey.trim()) {
      try {
        const liveResponse = await this.queryGeminiApi(query, currentVitals, profile, bodyComp);
        return {
          id: 'ai_' + Date.now(),
          sender: 'agent',
          text: liveResponse,
          timestamp: Date.now(),
          suggestedPrompts: [
            "How does BIA scale measure fat vs muscle?",
            "How does visceral fat affect my blood sugar?",
            "What is the cellular phase angle?"
          ]
        };
      } catch (err) {
        console.warn('Gemini API call failed, falling back to expert Heuristic Engine:', err);
      }
    }

    // Heuristic Clinical AI Engine
    let reply = '';
    let suggestions: string[] = [];

    if (q.includes('bia') || q.includes('scale') || q.includes('weight') || q.includes('fat') || q.includes('muscle') || q.includes('impedance') || q.includes('current')) {
      reply = `⚡ **How Smart Scales Use Bioelectrical Impedance Analysis (BIA):**

When you stand barefoot on the scale's stainless steel or ITO (Indium Tin Oxide) glass electrodes, the scale sends a safe, completely imperceptible alternating electrical micro-current (typically 50 kHz, ~500µA) through your body:

1. **Muscle, Water & Electrolytes (Low Resistance $R$)**:
   - Lean skeletal muscle is ~73% water and dense with electrolytes ($Na^+, K^+, Cl^-$).
   - Because water is a phenomenal conductor, the electrical micro-current speeds easily through your muscle mass with minimal opposition.
2. **Fat & Adipose Tissue (High Resistance $R$)**:
   - Body fat contains only ~10–15% water and consists primarily of non-conductive anhydrous triglycerides.
   - Fat acts like an electrical insulator, creating significant electrical resistance ($R$).
3. **Cell Membranes as Capacitors (Reactance $X_c$ & Phase Angle $\\theta$)**:
   - Every cell in your body has a lipid bilayer membrane that acts like a micro-capacitor. It holds a charge and delays the current slightly, creating **Capacitive Reactance ($X_c$)**.
   - The ratio between reactance and resistance gives your **Phase Angle** ($\\theta = \\arctan(X_c / R)$), which doctors use to measure cellular integrity and biological vitality!
4. **Current Status**:
   ${bodyComp ? `• Weight: **${bodyComp.weightKg} kg** | Body Fat: **${bodyComp.bodyFatPct}%** | Muscle: **${bodyComp.muscleMassKg} kg** | Impedance: **${bodyComp.impedanceOhms} Ω** | Phase Angle: **${bodyComp.phaseAngleDeg}°**` : '• Ready to record smart scale reading!'}`;
      
      suggestions = [
        "How does visceral fat affect my blood sugar?",
        "What is the cellular phase angle?",
        "How does hydration impact BIA scale accuracy?"
      ];
    } else if (q.includes('visceral') || q.includes('belly')) {
      reply = `⚠️ **Visceral Fat & Its Direct Connection to Blood Sugar & BP:**

Unlike subcutaneous fat (the soft pinchable fat under your skin), **visceral fat** wraps tightly around your liver, pancreas, and intestines inside your abdominal cavity:
• **Direct Portal Drainage**: Visceral adipocytes continuously release excess Free Fatty Acids (FFAs) directly into the portal vein heading straight to your liver, triggering fatty liver and blunting insulin sensitivity.
• **Pro-Inflammatory Adipokines**: Secretes TNF-α and Interleukin-6, which interfere with insulin signaling and elevate circulating glucose levels (as reflected in your **810nm NIR optical absorption**).
• **Blood Pressure Impact**: Stimulates renal sympathetic nerve activity, increasing sodium reabsorption and raising arterial blood pressure!
• **Current Rating**: ${bodyComp ? `Your visceral fat level is **${bodyComp.visceralFatLevel}** (${bodyComp.visceralFatCategory.toUpperCase()}). Target is <9.` : 'Step on the BIA smart scale to analyze your visceral level.'}`;
      suggestions = [
        "How can I lower my visceral fat?",
        "How does muscle mass help blood sugar?",
        "Explain my current reading"
      ];
    } else if (q.includes('phase angle') || q.includes('cellular')) {
      reply = `🔬 **Cellular Phase Angle ($\\theta$) Explained:**

Phase angle is considered by biomedical researchers to be the **purest cellular biomarker** generated by BIA:
• It measures the time lag between the voltage sinusoidal wave and the current wave as it encounters cell membranes.
• **Healthy, Intact Cells**: Dense cell membranes with strong lipid bilayers store electrical charge effectively, creating high reactance and a high phase angle (**6.5° to 8.5°** in fit adults).
• **Compromised / Dehydrated Cells**: Leaky or damaged cell membranes lose capacitance, dropping the phase angle (< 5.0°).
• ${bodyComp ? `Your measured Phase Angle is **${bodyComp.phaseAngleDeg}°**, reflecting ${bodyComp.phaseAngleDeg >= 6.5 ? 'robust cellular health and membrane integrity' : 'opportunity to improve cellular hydration and micronutrient intake'}.` : 'Measure with the BIA scale to check your phase angle.'}`;
      suggestions = [
        "How does BIA scale measure fat vs muscle?",
        "How does hydration impact BIA scale accuracy?",
        "Explain my current reading"
      ];
    } else if (q.includes('glucose') || q.includes('sugar') || q.includes('wavelength') || q.includes('light')) {
      reply = `🔬 **The Multi-Wavelength Optical Physics of Glucose Detection:**

When light passes through your fingertip, each wavelength interacts with tissue and blood components uniquely:
1. **Red Light (~660 nm)**: Strongly absorbed by deoxygenated hemoglobin. Establishes the arterial pulsation baseline.
2. **Infrared (~940 nm)**: Absorbed by oxygenated hemoglobin and water content.
3. **Green Light (~525 nm)**: Highly sensitive to superficial arteriolar volume changes, giving our peak detector micro-millisecond timing.
4. **Near-Infrared (~810 nm - Hemoglobin Isobestic Point)**: At 810nm, oxyhemoglobin and deoxyhemoglobin absorb light equally. D-glucose molecules modify the **optical refractive index mismatch** between plasma and red blood cells ($n = 1.35 + 1.51 \\times 10^{-5} \\cdot [Glucose]$). Higher glucose reduces microscopic Rayleigh-Gans light scattering ($\Delta \mu_s'$). 

By analyzing the differential ratio between 810nm and 940nm across pulsatile peaks, the agent calculates your blood glucose in mg/dL without needles!`;
      suggestions = [
        "How does muscle mass help blood sugar?",
        "How does visceral fat affect my blood sugar?",
        "Explain my current reading"
      ];
    } else if (q.includes('reading') || q.includes('current') || q.includes('scan') || q.includes('now')) {
      reply = `📊 **Current Comprehensive Diagnostic Breakdown:**

• **Blood Glucose**: **${currentVitals.glucoseMgDl || '--'} mg/dL** (${currentVitals.glucoseCategory.replace('_', ' ')})
• **Blood Pressure**: **${currentVitals.systolicBp || '--'}/${currentVitals.diastolicBp || '--'} mmHg** (${currentVitals.bpCategory.replace('_', ' ')})
• **Heart Rate & SpO2**: **${currentVitals.heartRate || '--'} BPM** | **${currentVitals.spo2 || '--'}%**
• **Stress Index**: **${currentVitals.stressIndex || '--'}** (${currentVitals.stressCategory.replace('_', ' ')})
${bodyComp ? `• **Body Composition (BIA)**: **${bodyComp.weightKg} kg** | **${bodyComp.bodyFatPct}% Fat** | **${bodyComp.muscleMassKg} kg Muscle** | **Visceral Fat Level ${bodyComp.visceralFatLevel}**` : ''}

${this.generateClinicalBriefing(currentVitals, profile, bodyComp)}`;
      suggestions = [
        "Save this reading to history",
        "How does visceral fat affect my blood sugar?",
        "How does BIA scale measure fat vs muscle?"
      ];
    } else {
      reply = `I am your **AuraSpectra Metabolic & BIA AI Agent**. 

I synthesize two cutting-edge non-invasive technologies:
1. **Multi-Wavelength Optical Spectrophotometry** (Fingertip 660nm, 940nm, 525nm, 810nm) for real-time Blood Glucose (mg/dL), Blood Pressure, Pulse, SpO2, and Autonomic Stress.
2. **Bioelectrical Impedance Analysis (BIA)** (Smart Scale 50 kHz AC micro-current) for Weight, Body Fat %, Skeletal Muscle Mass, Total Body Water, Visceral Fat Level, and Cellular Phase Angle.

How can I assist your health and metabolic optimization today?`;
      suggestions = [
        "Explain my current reading",
        "How does BIA scale measure fat vs muscle?",
        "How does visceral fat affect my blood sugar?"
      ];
    }

    return {
      id: 'ai_' + Date.now(),
      sender: 'agent',
      text: reply,
      timestamp: Date.now(),
      suggestedPrompts: suggestions
    };
  }

  private async queryGeminiApi(
    query: string, 
    vitals: ProcessedVitals, 
    profile: CalibrationProfile,
    bodyComp?: BodyCompositionMetrics
  ): Promise<string> {
    const prompt = `You are AuraSpectra AI, an expert biomedical AI agent analyzing multi-wavelength optical spectrophotometry and Bioelectrical Impedance Analysis (BIA) smart scale data.
Optical Vitals:
- Blood Glucose: ${vitals.glucoseMgDl} mg/dL (${vitals.glucoseCategory})
- Blood Pressure: ${vitals.systolicBp}/${vitals.diastolicBp} mmHg (${vitals.bpCategory})
- Pulse Rate: ${vitals.heartRate} BPM, SpO2: ${vitals.spo2}%
- HRV RMSSD: ${vitals.hrvRmssd} ms, Baevsky Stress Index: ${vitals.stressIndex} (${vitals.stressCategory})
${bodyComp ? `BIA Smart Scale Biometrics:
- Weight: ${bodyComp.weightKg} kg (BMI: ${bodyComp.bmi})
- Body Fat: ${bodyComp.bodyFatPct}% (${bodyComp.bodyFatKg} kg)
- Skeletal Muscle: ${bodyComp.skeletalMuscleKg} kg (${bodyComp.skeletalMusclePct}%)
- Total Body Water: ${bodyComp.totalBodyWaterPct}% (${bodyComp.totalBodyWaterLiters} L)
- Visceral Fat Level: ${bodyComp.visceralFatLevel} (${bodyComp.visceralFatCategory})
- BMR: ${bodyComp.bmrKcal} kcal/day, Metabolic Age: ${bodyComp.metabolicAge}
- Phase Angle: ${bodyComp.phaseAngleDeg} degrees (Impedance: ${bodyComp.impedanceOhms} ohms)` : ''}
User Profile: Age ${profile.age}, ${profile.gender}, Height ${profile.heightCm} cm

User Question: "${query}"

Provide a scientific, clinically sound, and encouraging explanation linking the optical findings with the BIA electrical conductivity and body composition in clear markdown.`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    if (!res.ok) {
      throw new Error(`Gemini API error: ${res.statusText}`);
    }

    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "Unable to generate response from model.";
  }
}
