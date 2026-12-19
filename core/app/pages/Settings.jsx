import { Navigate } from 'react-router-dom';
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  FormField,
  Input,
  ProfileHeader,
  RadioGroup,
  SeoMeta,
  Badge,
  useTheme,
  useToast,
} from '../../ui/index.js';

export function SettingsIndex() {
  return <Navigate to="profile" replace />;
}

export function ProfileSettings() {
  const toast = useToast();
  return (
    <Card>
      <SeoMeta title="Profile settings" noindex />
      <CardHeader title="Profile" description="How you appear to other people." />
      <CardBody className="space-y-6">
        <ProfileHeader
          name="Amina Wanjiku"
          subtitle="amina@example.com"
          badges={<Badge tone="brand">Administrator</Badge>}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Full name">
            <Input defaultValue="Amina Wanjiku" />
          </FormField>
          <FormField label="Phone" hint="Used for M-Pesa receipts.">
            <Input type="tel" defaultValue="+254 700 000 000" />
          </FormField>
        </div>
      </CardBody>
      <CardFooter>
        <Button onClick={() => toast({ title: 'Profile saved', tone: 'success' })}>
          Save changes
        </Button>
      </CardFooter>
    </Card>
  );
}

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
