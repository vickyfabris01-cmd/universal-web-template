import { Card, CardBody, CardHeader, RadioGroup, SeoMeta, useTheme } from '../../ui/index.js';

export function AppearanceSettings() {
  const { mode, setMode } = useTheme();
  return (
    <Card>
      <SeoMeta title="Appearance" noindex />
      <CardHeader title="Appearance" description="Choose how the app looks on this device." />
      <CardBody>
        <RadioGroup
          legend="Theme"
          value={mode}
          onChange={setMode}
          options={[
            {
              value: 'system',
              label: 'Match my device',
              description: 'Switches automatically with your system setting.',
            },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </CardBody>
    </Card>
  );
}
