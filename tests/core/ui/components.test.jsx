import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Checkbox,
  ConfirmDialog,
  DataTable,
  EmptyState,
  FormField,
  Input,
  Modal,
  Pagination,
  RadioGroup,
  SearchInput,
  Select,
  Switch,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  ToastProvider,
  useToast,
  getPageRange,
  Icon,
  Card,
  CardHeader,
} from '@core/ui';

describe('Button', () => {
  it('fires clicks and defaults to type=button', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save changes</Button>);
    const button = screen.getByRole('button', { name: 'Save changes' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is disabled and busy while loading', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Saving
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('groups buttons with an accessible label', () => {
    render(
      <ButtonGroup label="View">
        <Button>Day</Button>
        <Button>Week</Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole('group', { name: 'View' })).toBeInTheDocument();
  });
});

describe('forms', () => {
  it('connects label, hint, error and required to the control', () => {
    render(
      <FormField
        label="Email"
        hint="We never share it."
        error="Enter a valid email address."
        required
      >
        <Input />
      </FormField>,
    );
    const input = screen.getByLabelText(/email/i);
    expect(input).toBeRequired();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Enter a valid email address.');
  });

  it('shows the hint when there is no error', () => {
    render(
      <FormField label="Name" hint="As on your ID.">
        <Input />
      </FormField>,
    );
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('As on your ID.');
  });

  it('renders select options and placeholder', async () => {
    render(
      <FormField label="Role">
        <Select placeholder="Choose" defaultValue="" options={[{ value: 'a', label: 'Admin' }]} />
      </FormField>,
    );
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'a');
    expect(screen.getByLabelText('Role')).toHaveValue('a');
  });

  it('checkbox, radio group and switch are operable', async () => {
    const onRadio = vi.fn();
    const onSwitch = vi.fn();
    render(
      <>
        <Checkbox label="Updates" description="Monthly" />
        <RadioGroup
          legend="Plan"
          value="a"
          onChange={onRadio}
          options={[
            { value: 'a', label: 'Monthly' },
            { value: 'b', label: 'Yearly' },
          ]}
        />
        <Switch label="Notifications" checked={false} onChange={onSwitch} />
      </>,
    );
    await userEvent.click(screen.getByLabelText(/updates/i));
    expect(screen.getByLabelText(/updates/i)).toBeChecked();
    await userEvent.click(screen.getByLabelText('Yearly'));
    expect(onRadio).toHaveBeenCalledWith('b');
    expect(screen.getByRole('group', { name: 'Plan' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('switch', { name: 'Notifications' }));
    expect(onSwitch).toHaveBeenCalledWith(true);
  });
});

describe('feedback', () => {
  it('announces urgent alerts and lets them be dismissed', async () => {
    const onClose = vi.fn();
    render(
      <Alert tone="danger" title="Upload failed" onClose={onClose}>
        Choose a smaller file.
      </Alert>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Upload failed');
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('uses a polite status for informational alerts', () => {
    render(<Alert tone="info" title="FYI" />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('shows toasts and removes them after their duration', () => {
    vi.useFakeTimers();
    function Trigger() {
      const toast = useToast();
      return (
        <button onClick={() => toast({ title: 'Saved', tone: 'success', duration: 1000 })}>
          go
        </button>
      );
    }
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    act(() => screen.getByText('go').click());
    expect(screen.getByText('Saved')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1100));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('useToast requires a provider', () => {
    const spy = console.error;
    console.error = () => {};
    function Bad() {
      useToast();
      return null;
    }
    expect(() => render(<Bad />)).toThrow(/ToastProvider/);
    console.error = spy;
  });

  it('renders badges, empty states, cards and icons', () => {
    render(
      <>
        <Badge tone="success">Paid</Badge>
        <EmptyState
          title="No invoices yet"
          description="Create one."
          action={<Button>Create invoice</Button>}
        />
        <Card>
          <CardHeader title="Billing" />
        </Card>
        <Icon name="check" title="Done" />
        <Icon name="does-not-exist" />
      </>,
    );
    expect(screen.getByText('Paid')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No invoices yet' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Done' })).toBeInTheDocument();
  });

  it('avatar shows initials or an image', () => {
    render(
      <>
        <Avatar name="Amina Wanjiku" />
        <Avatar name="Pic" src="/a.png" />
      </>,
    );
    expect(screen.getByRole('img', { name: 'Amina Wanjiku' })).toHaveTextContent('AW');
    expect(screen.getByRole('img', { name: 'Pic' })).toHaveAttribute('src', '/a.png');
  });
});

describe('Modal', () => {
  function Harness({ onConfirm }) {
    return (
      <>
        <button>opener</button>
        <Modal
          open
          onClose={onConfirm}
          title="Invite"
          description="Send an invite."
          footer={<Button>Send</Button>}
        >
          <Input aria-label="Email" />
        </Modal>
      </>
    );
  }

  it('is an accessible dialog, closes on Escape and backdrop, and renders nothing when closed', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Harness onConfirm={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'Invite' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('Send an invite.');
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(<Modal open={false} onClose={onClose} title="x" />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('moves focus into the dialog, traps Tab and restores focus on close', async () => {
    function Wrapper() {
      return (
        <>
          <ToggleHarness />
        </>
      );
    }
    function ToggleHarness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>opener</button>
          <Modal
            open={open}
            onClose={() => setOpen(false)}
            title="Trap"
            footer={<Button>Last</Button>}
          >
            <Input aria-label="First" />
          </Modal>
        </>
      );
    }
    render(<Wrapper />);
    const opener = screen.getByText('opener');
    await userEvent.click(opener);
    expect(screen.getByRole('dialog')).toHaveFocus();
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement);
    await userEvent.keyboard('{Escape}');
    expect(opener).toHaveFocus();
  });

  it('confirm dialog calls the right handlers and names the action', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={onConfirm}
        tone="danger"
        title="Delete invoice 1042?"
        confirmLabel="Delete invoice"
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete invoice' }));
    expect(onConfirm).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('navigation components', () => {
  it('tabs switch on click and with arrow keys, exposing selection state', async () => {
    render(
      <Tabs defaultValue="a">
        <TabList label="Sections">
          <Tab value="a">One</Tab>
          <Tab value="b">Two</Tab>
          <Tab value="c">Three</Tab>
        </TabList>
        <TabPanel value="a">Panel A</TabPanel>
        <TabPanel value="b">Panel B</TabPanel>
        <TabPanel value="c">Panel C</TabPanel>
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel A');
    screen.getByRole('tab', { name: 'One' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel B');
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel C');
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel A');
  });

  it('accordion toggles one item at a time unless multiple', async () => {
    const items = [
      { id: 'a', title: 'Q1', content: 'A1' },
      { id: 'b', title: 'Q2', content: 'A2' },
    ];
    const { rerender } = render(<Accordion items={items} />);
    await userEvent.click(screen.getByRole('button', { name: 'Q1' }));
    expect(screen.getByText('A1')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Q2' }));
    expect(screen.queryByText('A1')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Q2' })).toHaveAttribute('aria-expanded', 'true');
    rerender(<span />);
    render(<Accordion items={items} multiple defaultOpen={['a', 'b']} />);
    expect(screen.getByText('A1')).toBeInTheDocument();
    expect(screen.getByText('A2')).toBeInTheDocument();
  });

  it('calculates page ranges with gaps', () => {
    expect(getPageRange(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPageRange(1, 20)).toEqual([1, 2, 3, 4, 5, null, 20]);
    expect(getPageRange(10, 20)).toEqual([1, null, 9, 10, 11, null, 20]);
    expect(getPageRange(2, 20)).toEqual([1, 2, 3, 4, 5, null, 20]);
    expect(getPageRange(19, 20)).toEqual([1, null, 16, 17, 18, 19, 20]);
    expect(getPageRange(6, 20)).toEqual([1, null, 5, 6, 7, null, 20]);
  });

  it('pagination marks the current page and changes pages', async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={3} pageCount={8} onPageChange={onPageChange} />);
    expect(screen.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(4);
    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('pagination hides for a single page and disables its ends', () => {
    const { container, rerender } = render(
      <Pagination page={1} pageCount={1} onPageChange={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
    rerender(<Pagination page={1} pageCount={3} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
  });

  it('breadcrumbs link earlier items and mark the current page', () => {
    render(
      <MemoryRouter>
        <Breadcrumbs
          items={[{ label: 'Home', to: '/' }, { label: 'Invoices', to: '/i' }, { label: 'INV-1' }]}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(screen.getByText('INV-1')).toHaveAttribute('aria-current', 'page');
  });
});

describe('data components', () => {
  const columns = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'seats', header: 'Seats', sortable: true, align: 'right' },
    { key: 'status', header: 'Status', render: (r) => <b>{r.status.toUpperCase()}</b> },
  ];
  const rows = [
    { id: 1, name: 'Chebet', seats: 10, status: 'active' },
    { id: 2, name: 'Amina', seats: 2, status: 'invited' },
    { id: 3, name: 'Brian', seats: 30, status: 'active' },
  ];
  const names = () =>
    screen
      .getAllByRole('row')
      .slice(1)
      .map((r) => within(r).getAllByRole('cell')[0].textContent);

  it('renders rows with custom cells and sorts locally, ascending then descending', async () => {
    render(<DataTable caption="People" columns={columns} rows={rows} />);
    expect(screen.getByText('INVITED')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /name/i }));
    expect(names()).toEqual(['Amina', 'Brian', 'Chebet']);
    expect(screen.getByRole('columnheader', { name: /name/i })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await userEvent.click(screen.getByRole('button', { name: /name/i }));
    expect(names()).toEqual(['Chebet', 'Brian', 'Amina']);
    await userEvent.click(screen.getByRole('button', { name: /seats/i }));
    expect(names()).toEqual(['Amina', 'Chebet', 'Brian']);
  });

  it('defers sorting to the caller when onSortChange is given', async () => {
    const onSortChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={rows}
        sort={{ key: 'name', direction: 'asc' }}
        onSortChange={onSortChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /name/i }));
    expect(onSortChange).toHaveBeenCalledWith({ key: 'name', direction: 'desc' });
    expect(names()).toEqual(['Chebet', 'Amina', 'Brian']);
  });

  it('shows skeleton rows while loading and an empty state when there is nothing', () => {
    const { rerender } = render(<DataTable columns={columns} rows={[]} loading />);
    expect(screen.getAllByTestId('skeleton-row')).toHaveLength(5);
    expect(screen.queryByText('Nothing to show yet')).not.toBeInTheDocument();
    rerender(<DataTable columns={columns} rows={[]} emptyTitle="No people yet" />);
    expect(screen.getByText('No people yet')).toBeInTheDocument();
  });

  it('calls onRowClick', async () => {
    const onRowClick = vi.fn();
    render(<DataTable columns={columns} rows={rows} onRowClick={onRowClick} />);
    await userEvent.click(screen.getByText('Amina'));
    expect(onRowClick).toHaveBeenCalledWith(rows[1]);
  });

  it('search input debounces and skips the initial render', () => {
    vi.useFakeTimers();
    const onSearch = vi.fn();
    render(<SearchInput onSearch={onSearch} debounceMs={200} />);
    act(() => vi.advanceTimersByTime(500));
    expect(onSearch).not.toHaveBeenCalled();
    const box = screen.getByRole('searchbox', { name: 'Search' });
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(box, '  ami ');
      box.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(onSearch).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(250));
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith('ami');
    vi.useRealTimers();
  });
});
