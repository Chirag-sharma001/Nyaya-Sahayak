import { Box } from '@mui/material';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState, useRef } from 'react';

import { LanguageSelector } from '../components/LanguageSelector';
import { TranslationInput } from '../components/TranslationInput';
import { TranslationProgress } from '../components/TranslationProgress';
import { SUPPORTED_LANGUAGES } from '../types/translation.types';

import type { TranslationStatus, TranslationResult } from '../components/TranslationProgress';
import type { SupportedLanguageCode} from '../types/translation.types';

const MOCK_TRANSLATION_RESULTS: Record<string, string> = {
  hi: 'यह एक अनुवादित कानूनी दस्तावेज़ का नमूना है। भारतीय कानून के अंतर्गत सभी पक्षों के अधिकार सुरक्षित हैं।',
  mr: 'हे भाषांतरित कायदेशीर दस्तऐवजाचे नमुना आहे. भारतीय कायद्यांतर्गत सर्व पक्षांचे हक्क सुरक्षित आहेत.',
  ta: 'இது மொழிபெயர்க்கப்பட்ட சட்ட ஆவணத்தின் மாதிரி. இந்திய சட்டத்தின் கீழ் அனைத்து தரப்பினரின் உரிமைகளும் பாதுகாக்கப்படுகின்றன.',
  te: 'ఇది అనువదించబడిన చట్టపరమైన పత్రం యొక్క నమూనా. భారతీయ చట్టం ప్రకారం అన్ని పక్షాల హక్కులు సంరక్షించబడతాయి.',
  bn: 'এটি একটি অনূদিত আইনি দলিলের নমুনা। ভারতীয় আইনের অধীনে সকল পক্ষের অধিকার সুরক্ষিত।',
  gu: 'Aa anuvadit kanooni dastavejno namuno. Bhartiya kayda antargat tamam paksono adhikar surakshit chhe.',
  en: 'This is a sample translated legal document. Rights of all parties are protected under Indian Law.',
};

const TranslationPage = (): JSX.Element => {
  const [sourceLang, setSourceLang] = useState<SupportedLanguageCode>('en');
  const [targetLang, setTargetLang] = useState<SupportedLanguageCode>('hi');
  const [translationStatus, setTranslationStatus] = useState<TranslationStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [estimatedSeconds, setEstimatedSeconds] = useState(0);
  const [translationResult, setTranslationResult] = useState<TranslationResult | undefined>();
  const [lastSourceText, setLastSourceText] = useState('');
  const cancelRef = useRef(false);

  const handleSwap = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
  };

  const handleTranslate = (text: string, documentId?: string) => {
    console.log('Translating doc:', documentId);
    cancelRef.current = false;
    setLastSourceText(text);
    setTranslationStatus('translating');
    setProgress(0);
    setTranslationResult(undefined);

    const lines = text.split('\n');
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const estimatedMs = Math.max(2000, wordCount * 30);
    const totalSteps = 20;
    const stepMs = estimatedMs / totalSteps;
    setEstimatedSeconds(Math.ceil(estimatedMs / 1000));
    let step = 0;

    const interval = setInterval(() => {
      if (cancelRef.current) {
        clearInterval(interval);
        setTranslationStatus('idle');
        setProgress(0);
        return;
      }
      step++;
      const newProgress = Math.min((step / totalSteps) * 100, 100);
      setProgress(newProgress);
      setEstimatedSeconds(Math.ceil(((totalSteps - step) * stepMs) / 1000));
      if (step >= totalSteps) {
        clearInterval(interval);

        const fullTranslation =
          MOCK_TRANSLATION_RESULTS[targetLang] ??
          `[Translated to ${SUPPORTED_LANGUAGES[targetLang].name}]`;

        // Build per-line segments with randomised confidence scores
        const translatedLines = fullTranslation.split(/[।.]\s*/).filter(Boolean);
        const segments = lines.map((line, idx) => ({
          lineNumber: idx + 1,
          originalText: line,
          translatedText: line.trim()
            ? (translatedLines[idx % translatedLines.length] ?? line)
            : '',
          // Randomize confidence: empty lines get 1.0, others get 0.45-0.98
          confidence: line.trim()
            ? 0.45 + Math.random() * 0.53
            : 1,
        }));

        const avgConfidence =
          segments.filter((s) => s.originalText.trim()).reduce((acc, s) => acc + s.confidence, 0) /
          Math.max(segments.filter((s) => s.originalText.trim()).length, 1);

        const mockResult: TranslationResult = {
          translatedText: fullTranslation,
          confidence: avgConfidence,
          timeTakenMs: estimatedMs,
          wordCount: Math.round(wordCount * 0.95),
          segments,
        };
        setTranslationResult(mockResult);
        setTranslationStatus('completed');
      }
    }, stepMs);
  };

  const handleCancel = () => {
    cancelRef.current = true;
  };

  return (
    <Stack spacing={2}>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
        Translation
      </Typography>
      <Card>
        <CardContent>
          <Typography color="text.secondary" variant="body2" gutterBottom>
            Perform multilingual legal translation with terminology controls and bilingual export
            support.
          </Typography>

          <Box sx={{ mt: 3, mb: 1 }}>
            <LanguageSelector
              sourceLanguage={sourceLang}
              targetLanguage={targetLang}
              onSourceChange={setSourceLang}
              onTargetChange={setTargetLang}
              onSwap={handleSwap}
              disabled={translationStatus === 'translating'}
            />
          </Box>
        </CardContent>
      </Card>

      <TranslationInput
        isTranslating={translationStatus === 'translating'}
        onTranslate={handleTranslate}
      />

      <TranslationProgress
        status={translationStatus}
        progress={progress}
        estimatedSeconds={estimatedSeconds}
        result={translationResult}
        onCancel={handleCancel}
        sourceText={lastSourceText}
        sourceLangLabel={SUPPORTED_LANGUAGES[sourceLang].name}
        targetLangLabel={SUPPORTED_LANGUAGES[targetLang].name}
      />
    </Stack>
  );
};

export default TranslationPage;