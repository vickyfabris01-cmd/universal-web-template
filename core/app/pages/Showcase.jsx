import { useState } from 'react';
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Checkbox,
  ConfirmDialog,
  Container,
  DataTable,
  EmptyState,
  FilterBar,
  FormField,
  Input,
  Modal,
  PageHeader,
  Pagination,
  RadioGroup,
  SearchInput,
  Select,
  SeoMeta,
  Skeleton,
  Spinner,
  Switch,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Textarea,
  semanticColors,
  useToast,
} from '../../ui/index.js';

const swatch = {
  bg: 'bg-bg',
  surface: 'bg-surface',
  'surface-muted': 'bg-surface-muted',
  line: 'bg-line',
  'line-strong': 'bg-line-strong',
  fg: 'bg-fg',
  'fg-muted': 'bg-fg-muted',
  'fg-subtle': 'bg-fg-subtle',
  'brand-600': 'bg-brand-600',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
};

const people = [
  { id: 1, name: 'Amina Wanjiku', role: 'Administrator', status: 'Active', seats: 12 },
  { id: 2, name: 'Brian Otieno', role: 'Manager', status: 'Active', seats: 8 },
  { id: 3, name: 'Chebet Kiplagat', role: 'Worker', status: 'Suspended', seats: 3 },
  { id: 4, name: 'David Mwangi', role: 'Resident', status: 'Invited', seats: 1 },
];

const columns = [
  {
    key: 'name',
    header: 'Name',
    sortable: true,
    render: (r) => (
      <span className="flex items-center gap-3">
        <Avatar name={r.name} size={28} />
        {r.name}
      </span>
    ),
  },
  { key: 'role', header: 'Role', sortable: true },
  {
    key: 'status',
    header: 'Status',
    render: (r) => (
      <Badge tone={{ Active: 'success', Suspended: 'danger', Invited: 'info' }[r.status]}>
        {r.status}
      </Badge>
    ),
  },
  { key: 'seats', header: 'Seats', align: 'right', sortable: true },
];

function Block({ title, children }) {
  return (
    <section className="mt-10 first:mt-0">
      <h2 className="mb-4 text-lg font-semibold text-fg">{title}</h2>
      {children}
    </section>
  );
}

function Foundations() {
  return (
    <>
      <Block title="Colour tokens">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {semanticColors.map((c) => (
            <li key={c.name} className="flex items-center gap-3 text-sm">
              <span className={`h-9 w-9 rounded-control border border-line ${swatch[c.name]}`} />
              <span>
                <span className="block font-medium text-fg">{c.name}</span>
                <span className="text-fg-muted">{c.use}</span>
              </span>
            </li>
          ))}
        </ul>
      </Block>
      <Block title="Type scale">
        <div className="space-y-3">
          <p className="text-4xl font-semibold">Heading one, 36 px</p>
          <p className="text-2xl font-semibold">Heading two, 24 px</p>
          <p className="text-lg font-semibold">Heading three, 18 px</p>
          <p className="max-w-prose text-base text-fg-muted">
            Body text, 16 px. Lines stay under about 70 characters so they remain easy to read.
          </p>
          <p className="text-sm text-fg-muted">Small text, 14 px, for hints and table cells.</p>
        </div>
      </Block>
      <Block title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Save changes</Button>
          <Button variant="secondary">Cancel</Button>
          <Button variant="ghost">Skip</Button>
          <Button variant="danger">Delete invoice</Button>
          <Button variant="link">Learn more</Button>
          <Button loading>Saving</Button>
          <Button disabled>Unavailable</Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <ButtonGroup label="View">
            <Button variant="secondary">Day</Button>
            <Button variant="secondary">Week</Button>
            <Button variant="secondary">Month</Button>
          </ButtonGroup>
        </div>
      </Block>
      <Block title="Cards">
        <Card className="max-w-md">
          <CardHeader title="Billing contact" description="Where invoices are sent." />
          <CardBody className="text-sm text-fg-muted">finance@example.com</CardBody>
          <CardFooter>
            <Button variant="secondary" size="sm">
              Edit
            </Button>
          </CardFooter>
        </Card>
      </Block>
    </>
  );
}

function FormsDemo() {
  const [notify, setNotify] = useState(true);
  const [plan, setPlan] = useState('monthly');
  return (
    <div className="grid max-w-2xl gap-5">
      <FormField label="Full name" hint="As it appears on your invoices." required>
        <Input placeholder="Amina Wanjiku" />
      </FormField>
      <FormField label="Email" error="Enter a valid email address.">
        <Input type="email" defaultValue="amina@" />
      </FormField>
      <FormField label="Role">
        <Select
          placeholder="Choose a role"
          defaultValue=""
          options={[
            { value: 'admin', label: 'Administrator' },
            { value: 'manager', label: 'Manager' },
          ]}
        />
      </FormField>
      <FormField label="Notes">
        <Textarea placeholder="Anything we should know?" />
      </FormField>
      <Checkbox label="Send me product updates" description="About once a month." defaultChecked />
      <RadioGroup
        legend="Billing period"
        value={plan}
        onChange={setPlan}
        options={[
          { value: 'monthly', label: 'Monthly' },
          { value: 'yearly', label: 'Yearly', description: 'Two months free.' },
        ]}
      />
      <Switch label="Email notifications" checked={notify} onChange={setNotify} />
    </div>
  );
}

function FeedbackDemo() {
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <div className="grid max-w-2xl gap-3">
        <Alert tone="info" title="Scheduled maintenance">
          The system will be read-only on Sunday from 02:00 to 03:00.
        </Alert>
        <Alert tone="success" title="Payment received">
          Invoice 1042 is now paid.
        </Alert>
        <Alert tone="warning" title="Storage almost full">
          You have used 92% of your media storage.
        </Alert>
        <Alert tone="danger" title="Upload failed">
          The file is larger than 10 MB. Choose a smaller file and try again.
        </Alert>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Badge>Draft</Badge>
        <Badge tone="brand">New</Badge>
        <Badge tone="success">Paid</Badge>
        <Badge tone="warning">Due soon</Badge>
        <Badge tone="danger">Overdue</Badge>
        <Badge tone="info">Sent</Badge>
        <Spinner />
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button
          variant="secondary"
          onClick={() => toast({ title: 'Changes saved', tone: 'success' })}
        >
          Show toast
        </Button>
        <Button variant="secondary" onClick={() => setModal(true)}>
          Open dialog
        </Button>
        <Button variant="danger" onClick={() => setConfirm(true)}>
          Delete invoice
        </Button>
      </div>
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Invite a teammate"
        description="They will get an email with a sign-in link."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>
              Cancel
            </Button>
            <Button onClick={() => setModal(false)}>Send invite</Button>
          </>
        }
      >
        <FormField label="Email">
          <Input type="email" data-autofocus />
        </FormField>
      </Modal>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          toast({ title: 'Invoice deleted', tone: 'success' });
        }}
        tone="danger"
        title="Delete invoice 1042?"
        description="This cannot be undone."
        confirmLabel="Delete invoice"
      />
      <EmptyState
        className="mt-6 max-w-md rounded-panel border border-dashed border-line-strong"
        title="No invoices yet"
        description="Create your first invoice to start tracking payments."
        action={<Button>Create invoice</Button>}
      />
    </>
  );
}

function NavigationDemo() {
  const [page, setPage] = useState(4);
  return (
    <div className="max-w-2xl space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Invoices', to: '/app' },
          { label: 'Invoice 1042' },
        ]}
      />
      <Tabs defaultValue="one">
        <TabList label="Example tabs">
          <Tab value="one">Overview</Tab>
          <Tab value="two">Activity</Tab>
          <Tab value="three">Settings</Tab>
        </TabList>
        <TabPanel value="one">Overview content. Arrow keys move between tabs.</TabPanel>
        <TabPanel value="two">Activity content.</TabPanel>
        <TabPanel value="three">Settings content.</TabPanel>
      </Tabs>
      <Accordion
        items={[
          {
            id: 'a',
            title: 'How do I reset my password?',
            content: 'Use “Forgot password” on the sign-in page.',
          },
          { id: 'b', title: 'Can I change my role?', content: 'Ask an administrator.' },
        ]}
      />
      <Pagination page={page} pageCount={12} onPageChange={setPage} />
    </div>
  );
}

function DataDemo() {
  const [query, setQuery] = useState('');
  const rows = people.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="space-y-4">
      <FilterBar>
        <SearchInput
          onSearch={setQuery}
          placeholder="Search people"
          label="Search people"
          className="w-64"
        />
      </FilterBar>
      <DataTable
        caption="People"
        columns={columns}
        rows={rows}
        emptyTitle="No one matches your search"
        emptyDescription="Try a different name."
      />
    </div>
  );
}

export function ShowcasePage() {
  return (
    <Container className="py-12">
      <SeoMeta title="Components" />
      <PageHeader
        title="Design system"
        description="Every shared component in light and dark. Switch the theme with the button in the header."
      />
      <Tabs defaultValue="foundations">
        <TabList label="Component groups">
          <Tab value="foundations">Foundations</Tab>
          <Tab value="forms">Forms</Tab>
          <Tab value="feedback">Feedback</Tab>
          <Tab value="navigation">Navigation</Tab>
          <Tab value="data">Data</Tab>
        </TabList>
        <TabPanel value="foundations">
          <Foundations />
        </TabPanel>
        <TabPanel value="forms">
          <FormsDemo />
        </TabPanel>
        <TabPanel value="feedback">
          <FeedbackDemo />
        </TabPanel>
        <TabPanel value="navigation">
          <NavigationDemo />
        </TabPanel>
        <TabPanel value="data">
          <DataDemo />
        </TabPanel>
      </Tabs>
    </Container>
  );
}
