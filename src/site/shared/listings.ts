/**
 * Real excerpts from each repository's README on GitHub (Archelunch/<repo>), fetched 2026-12-05,
 * and, for the models, from each model card on Hugging Face (Egzakta/<model>), fetched the same day.
 * They are the plates for works that have no picture: the code is the image. Do not edit by hand;
 * refetch from the README if a repository changes.
 */
export const LISTINGS: Record<string, { lang: 'python' | 'text'; from: string; code: string }> = {
  "kvark-sparkle-2-0-35b-a3b": {
    "lang": "python",
    "from": "huggingface.co/Egzakta/Kvark-Sparkle-2.0-35B-A3B \u00b7 model card",
    "code": "# pip install \"transformers>=5.26.0\" tiktoken\nimport torch\nfrom transformers import AutoModelForImageTextToText, AutoProcessor\n\nmodel_id = \"Egzakta/Kvark-Sparkle-2.0-35B-A3B\"\nprocessor = AutoProcessor.from_pretrained(model_id, trust_remote_code=True)  # Qwen4 tokenizer is custom code\nmodel = AutoModelForImageTextToText.from_pretrained(model_id, dtype=torch.bfloat16, device_map=\"auto\")\n\nmessages = [{\"role\": \"user\", \"content\": [{\"type\": \"text\", \"text\": \"How many primes are there between 100 and 150?\"}]}]\ninputs = processor.apply_chat_template(\n    messages, add_generation_prompt=True, tokenize=True, return_dict=True, return_tensors=\"pt\",\n    reasoning_effort=\"high\",\n).to(model.device)\noutput = model.generate(**inputs, max_new_tokens=32768)\nprint(processor.decode(output[0][inputs[\"input_ids\"].shape[-1]:], skip_special_tokens=True))"
  },
  "kvark-sparkle-1-1-27b": {
    "lang": "python",
    "from": "huggingface.co/Egzakta/Kvark-Sparkle-1.1-27B \u00b7 model card",
    "code": "from huggingface_hub import hf_hub_download\n\nstop_rule = open(hf_hub_download(\"Egzakta/Kvark-Sparkle-1.1-27B\", \"stop_system.txt\")).read().strip()\nsystem = tool_instructions + \"\\n\\n\" + stop_rule  # tool_instructions: your agent's own system prompt"
  },
  "kvark-sparkle-1-0-27b": {
    "lang": "python",
    "from": "huggingface.co/Egzakta/Kvark-Sparkle-1.0-27B \u00b7 model card",
    "code": "from openai import OpenAI\n\nclient = OpenAI(base_url=\"http://localhost:8000/v1\", api_key=\"none\")\nresponse = client.chat.completions.create(\n    model=\"Egzakta/Kvark-Sparkle-1.0-27B-FP8\",\n    messages=[{\"role\": \"user\", \"content\": \"How many primes are there between 100 and 150?\"}],\n    max_tokens=65536,\n)\nmessage = response.choices[0].message\nprint(getattr(message, \"reasoning\", None))\nprint(message.content)\nprint(response.usage.completion_tokens, \"tokens\")"
  },
  "dspy-repl": {
    "lang": "python",
    "from": "github.com/Archelunch/dspy-repl · README",
    "code": "import dspy\nfrom dspy_repl import SchemeRLM, SQLRLM, HaskellRLM, JavaScriptRLM\n\ndspy.configure(lm=dspy.LM(\"openai/gpt-4o-mini\"))\n\nscheme_rlm = SchemeRLM(\"context, query -> answer\")\nresult = scheme_rlm(context=\"...\", query=\"...\")\nprint(result.answer)\nprint(result.trajectory)  # step-by-step REPL history\n\njs_rlm = JavaScriptRLM(\"context, query -> answer\")\njs_result = js_rlm(context=\"...\", query=\"...\")\nprint(js_result.answer)"
  },
  "dspy-toon": {
    "lang": "python",
    "from": "github.com/Archelunch/dspy-toon · README",
    "code": "import dspy\nfrom pydantic import BaseModel, Field\nfrom dspy_toon import ToonAdapter\n\n\nclass UserInfo(BaseModel):\n    name: str = Field(description=\"Full name\")\n    age: int = Field(ge=0, description=\"Age in years\")\n    occupation: str = Field(description=\"Job title\")\n\n\nclass ExtractUser(dspy.Signature):\n    \"\"\"Extract user information from text.\"\"\"\n\n    text: str = dspy.InputField()\n    user: UserInfo = dspy.OutputField()\n\n\nlm = dspy.LM(\"openai/gpt-4o-mini\")\ndspy.configure(lm=lm, adapter=ToonAdapter())\n\nextractor = dspy.Predict(ExtractUser)\nresult = extractor(text=\"Alice Johnson is a 35-year-old software engineer.\")\n\nprint(result.user.name)\nprint(result.user.model_dump())"
  },
  "vibe-dspy": {
    "lang": "python",
    "from": "github.com/Archelunch/vibe-dspy · README",
    "code": "import dspy\nfrom src.signature_generator import SignatureGenerator\n\n# Configure your LM (e.g., Gemini)\n# dspy.settings.configure(lm=...) \n\ngenerator = SignatureGenerator()\nresult = generator(prompt=\"Generate jokes by prompt\")\n\n# Print the generated Python code\nprint(generator.generate_code(result))"
  },
  "awesome-dspy-agents": {
    "lang": "python",
    "from": "github.com/Archelunch/awesome-dspy-agents · README",
    "code": "from awesome_dspy_agents.patterns.debate import ConsensusFreeDebate\n\nprogram = ConsensusFreeDebate(agent_count=2)\nfor name, predictor in program.named_predictors():\n    print(name, predictor.signature.instructions)"
  },
  "autoresearch-forgetting": {
    "lang": "text",
    "from": "github.com/Archelunch/autoresearch-forgetting · README",
    "code": "     PLAN             LOOP            DEBUG             FIX             SECURE            SHIP\n ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐\n │   Goal   │     │  Modify  │     │   Find   │     │   Fix    │     │  STRIDE  │     │  Stage   │\n │  Metric  │────▶│  Verify  │────▶│   Bugs   │────▶│  Errors  │────▶│  OWASP   │────▶│  Deploy  │\n │  Scope   │     │Keep/Drop │     │  Trace   │     │  Repair  │     │ Red Team │     │ Release  │\n └──────────┘     └──────────┘     └──────────┘     └──────────┘     └──────────┘     └──────────┘\n /autoresearch:   /autoresearch    /autoresearch:   /autoresearch:   /autoresearch:   /autoresearch:\n   plan                              debug            fix              security         ship\n\n ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐\n │  Probe   │     │ Scenario │     │ Predict  │     │  Reason  │\n │ Require- │     │   Edge   │     │ 5-Expert │     │  Debate  │\n │  ments   │     │  Cases   │     │  Swarm   │     │ Converge │\n └──────────┘     └──────────┘     └──────────┘     └──────────┘\n /autoresearch:   /autoresearch:   /autoresearch:   /autoresearch:\n   probe            scenario         predict          reason\n\n ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐\n │  Learn   │     │ Improve  │     │   Eval   │     │ Baseline │\n │   Docs   │     │ Research │     │ Analyze  │     │   Diff   │\n │   Gen    │     │   PRDs   │     │ Results  │     │ Verdict  │\n └──────────┘     └──────────┘     └──────────┘     └──────────┘\n /autoresearch:   /autoresearch:   /autoresearch:   /autoresearch:\n   learn            improve          evals            regression"
  },
  "lrx-solver": {
    "lang": "text",
    "from": "github.com/Archelunch/lrx-solver · README",
    "code": "E_r(n) <= T_m(n) = m(m+1)/2 + (r-1)(m-2)"
  }
};

/** Real figures for works without a plate image: the owner's own chart and table, as published. */
export const FIGURES: Record<string, { file: string; alt: string; from: string }> = {
  'creative-optimisation-tutorial': {
    file: 'creative-optimisation.png',
    alt: 'Bar chart, mean improvement per metric after optimisation: liking +0.552, word range +0.310, constraints +0.121, composite +0.025, genre fit 0, similarity −0.046, characters −0.062.',
    from: 'github.com/Archelunch/creative-optimisation-tutorial · artifacts/improvements_bar.png',
  },
  'i-taught-a-small-llm-to-write-fiction': {
    file: 'small-llm-fiction.png',
    alt: 'A table of fiction-writing tasks with columns for title, genre, characters, word range and constraints, beginning with Summer at Willow Pond, Data & Democracy and The Mapmaker’s Promise.',
    from: 'meandnotes.substack.com · cover of the post',
  },
};
