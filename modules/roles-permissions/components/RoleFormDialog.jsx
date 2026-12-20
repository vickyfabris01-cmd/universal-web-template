import { useState } from 'react';
import { permissionRegistry } from '@core/app/moduleRuntime.jsx';
import { getUserMessage, validate } from '@core/services';
import { Alert, Button, Checkbox, FormField, Input, Modal, Textarea } from '@core/ui';
import { rules } from '@core/services';

const schema = (isNew) => ({
  name: [rules.required('Enter a role name.'), rules.maxLength(80)],
  ...(isNew
    ? {
        key: [
          rules.required('Enter a key.'),
          rules.pattern(
            /^[a-z][a-z0-9_-]{1,39}$/,
            'Use lowercase letters, numbers, - or _ (2 to 40 characters).',
          ),
        ],
      }
    : {}),
});

/** Slug suggestion from a name. */
export const keyFromName = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

/** Create or edit a role. `role` is null to create. Permissions are grouped by the module that declares them. */
export function RoleFormDialog({ open, role, onClose, onSave }) {
  const isNew = !role;
  const [values, setValues] = useState({
    name: role?.name ?? '',
    key: role?.key ?? '',
    description: role?.description ?? '',
  });
  const [keyTouched, setKeyTouched] = useState(false);
  const [selected, setSelected] = useState(() => new Set(role?.permissions ?? []));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);
  const groups = permissionRegistry.grouped();

  const toggle = (key) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  async function submit(event) {
    event.preventDefault();
    const result = validate(values, schema(isNew));
    setErrors(result.errors);
    if (!result.valid) return;
    setBusy(true);
    setFormError(null);
    try {
      await onSave({ ...values, permissions: [...selected].sort() });
    } catch (error) {
      setFormError(getUserMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isNew ? 'New role' : `Edit ${role.name}`}
      description="Choose what people with this role can do."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="role-form" loading={busy}>
            {isNew ? 'Create role' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id="role-form" onSubmit={submit} noValidate className="space-y-5">
        {formError && (
          <Alert tone="danger" title="Could not save the role">
            {formError}
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Name" error={errors.name} required>
            <Input
              value={values.name}
              data-autofocus
              onChange={(e) =>
                setValues((v) => ({
                  ...v,
                  name: e.target.value,
                  key: isNew && !keyTouched ? keyFromName(e.target.value) : v.key,
                }))
              }
            />
          </FormField>
          <FormField
            label="Key"
            hint={isNew ? 'Used in code and the database. Cannot be changed later.' : undefined}
            error={errors.key}
          >
            <Input
              value={values.key}
              disabled={!isNew}
              onChange={(e) => {
                setKeyTouched(true);
                setValues((v) => ({ ...v, key: e.target.value }));
              }}
            />
          </FormField>
        </div>
        <FormField label="Description">
          <Textarea
            rows={2}
            value={values.description}
            onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))}
          />
        </FormField>
        <div className="space-y-4">
          {Object.entries(groups).map(([module, permissions]) =>
            permissions.length === 0 ? null : (
              <fieldset key={module}>
                <legend className="mb-2 text-sm font-semibold capitalize text-fg">
                  {module.replace(/-/g, ' ')}
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {permissions.map((p) => (
                    <Checkbox
                      key={p.key}
                      label={p.key}
                      description={p.description}
                      checked={selected.has(p.key)}
                      onChange={() => toggle(p.key)}
                    />
                  ))}
                </div>
              </fieldset>
            ),
          )}
        </div>
      </form>
    </Modal>
  );
}
