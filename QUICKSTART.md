# Quick Start Guide - Sanjaya Uvacca

## 🚀 5-Minute Setup

### Step 1: Install
```bash
npm install
```

### Step 2: Start Dev Server
```bash
npm run dev
```

### Step 3: Configure Vault
1. Open http://localhost:3000
2. Click **"Vault Settings"**
3. Enter your OpenAI API Key (starts with `sk-`)
4. Click **"Encrypt & Save"**

### Step 4: Begin Learning
1. Return to home page
2. Click **"Begin Session"**
3. Enter a topic (e.g., "Machine Learning Fundamentals")
4. Approve the generated syllabus
5. Start learning!

---

## 🎯 Example Session Flow

### Topic: "Bayesian Statistics"

**1. Syllabus Generated:**
```
Module 1: Foundations
  ├─ Concept: Probability Basics
  ├─ Concept: Conditional Probability
  └─ Concept: Bayes' Theorem

Module 2: Applications
  ├─ Concept: Bayesian Inference
  └─ Concept: Prior vs Posterior
```

**2. Lesson Loop (Concept: "Bayes' Theorem"):**
- **Metaphor View**: "Think of it like updating your beliefs with new evidence..."
- **Formal View**: "P(A|B) = P(B|A) × P(A) / P(B)"
- **Socratic Probes**:
  - "What happens when P(B) approaches 0?"
  - "Can you apply this to medical diagnosis?"
- **Micro-Exercise**: "Calculate P(Disease|Positive Test) given..."

**3. Grading:**
- Submit your answer
- Receive score (0.0-1.0) + feedback
- Click **"Proceed"** or **"Not Yet"**

**4. Recursive Reteach (if "Not Yet"):**
- System diagnoses confusion type
- Provides alternate explanation
- New micro-check

---

## 🔐 Vault Security

### How It Works
1. First run: Auto-generates `master.key` (32 random bytes)
2. Your API key is encrypted with AES-256-GCM
3. Encrypted data stored in `secrets.enc`
4. Both files are gitignored

### Verification
```bash
# Check that files exist
ls -la master.key secrets.enc

# Verify they're gitignored
git status  # Should NOT show these files
```

---

## 🎨 UI Features

### State Indicators
- **Blue Spinner**: System is generating content (LLM call in progress)
- **Green Panel**: Exercise passed, ready to proceed
- **Glass Panels**: All content containers use glassmorphism

### Keyboard Shortcuts
- `Tab` → Navigate between inputs
- `Enter` → Submit forms
- `Esc` → (Future: Cancel generation)

---

## 🐛 Common Issues

### "Vault is empty"
→ Visit `/settings` and configure your API key

### "Failed to decrypt vault"
→ Delete `master.key` and `secrets.enc`, then reconfigure

### Session disappears on refresh
→ Expected (in-memory storage). Database persistence coming in Phase 3.

### Slow lesson generation
→ Normal. GPT-4 calls take 5-15 seconds. Watch the spinner.

---

## 📊 What to Expect

### Syllabus Generation: ~10-20 seconds
The system generates a complete curriculum graph with prerequisites.

### Lesson Generation: ~5-15 seconds per concept
Each lesson includes metaphor + formal views + probes + exercise.

### Grading: ~3-8 seconds
LLM-as-Judge evaluates your submission against the rubric.

---

## 🎓 Tips for Best Results

### Choose Specific Topics
✅ "Gradient Descent in Neural Networks"  
❌ "AI" (too broad)

### Engage with Probes
The Socratic questions aren't decorative—answer them mentally before the exercise.

### Use "Not Yet" Honestly
The system learns from your struggles. Don't skip ahead if confused.

### Review the Syllabus
Click concepts to see prerequisites. The graph structure matters.

---

## 🔄 Next Steps

After your first session:
1. Check `implementation_plan.md` for roadmap
2. Read `README.md` for architecture details
3. Explore `lib/orchestrator/sanjayaMachine.ts` to see the state machine
4. Review `lib/schemas/packets.ts` for typed contracts

---

## 🆘 Need Help?

- **Architecture Questions**: See `README.md`
- **Design Rationale**: Read `SuperIntelligence.txt` (10-part spec)
- **State Machine**: Visualize with XState Inspector (coming soon)

---

**Ready to master something new? Start at http://localhost:3000** 🚀
