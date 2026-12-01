import type { CollectionConfig, FieldHook, NumberField, Where } from 'payload'
import { isLoggedIn } from '../server/access'
import { contentHooks } from '../server/revalidate'
import {
  adminOptions,
  PUBLIC_SALE_STATUSES,
  SALE_CATEGORIES,
  SALE_CONDITIONS,
  SALE_FUELS,
  SALE_TRANSMISSIONS,
} from '../lib/sales'

const slugify = (v: string) =>
  v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

/** Builds the web address from the title and model year when left empty. */
const formatSlug: FieldHook = ({ value, data }) => {
  const title = typeof data?.title === 'string' ? data.title : ''
  const year = data?.modelYear && !title.includes(String(data.modelYear)) ? String(data.modelYear) : ''
  const source = value || [title, year].filter(Boolean).join(' ')
  return source ? slugify(String(source)) : value
}

const yearField = (name: string, text: string, description: string): NumberField => ({
  name,
  label: text,
  type: 'number',
  min: 1950,
  max: new Date().getFullYear() + 1,
  index: true,
  admin: { description },
})

export const SalesCars: CollectionConfig = {
  slug: 'sales-cars',
  labels: { singular: 'Sales Vehicle', plural: 'Sales Vehicles' },
  admin: {
    useAsTitle: 'title',
    group: 'Car Sales',
    description:
      'Cars offered for sale on the “Buy a Car” page. This list is separate from the rental fleet (Catalog → Vehicles).',
    defaultColumns: ['image', 'title', 'modelYear', 'brand', 'price', 'status', 'featured', 'updatedAt'],
    listSearchableFields: ['title', 'brand', 'model', 'slug'],
    pagination: { defaultLimit: 50 },
  },
  access: {
    // Visitors never see drafts or unpublished listings, including through the REST API.
    read: ({ req }) => (req.user ? true : ({ status: { in: [...PUBLIC_SALE_STATUSES] } } as Where)),
    create: isLoggedIn,
    update: isLoggedIn,
    delete: isLoggedIn,
  },
  hooks: contentHooks,
  defaultSort: '-createdAt',
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      localized: true,
      maxLength: 140,
      admin: { description: 'e.g. Toyota Axio X. The model year is added automatically.' },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      hooks: { beforeValidate: [formatSlug] },
      admin: { description: 'Web address. Leave empty to create it from the title and model year.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'brand', type: 'text', required: true, index: true, maxLength: 60 },
        { name: 'model', type: 'text', required: true, index: true, maxLength: 80 },
        {
          name: 'category',
          type: 'select',
          required: true,
          index: true,
          options: adminOptions(SALE_CATEGORIES),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        yearField('modelYear', 'Model year', 'Leave empty if not confirmed.'),
        yearField('registrationYear', 'Registration year', 'Leave empty if unregistered or not confirmed.'),
        {
          name: 'price',
          label: 'Selling price (BDT)',
          type: 'number',
          min: 1,
          index: true,
          admin: { description: 'Leave empty to show “Price on Request”.' },
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Specifications (leave empty anything not verified; empty items are hidden)',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'mileage', label: 'Mileage (km)', type: 'number', min: 0 },
            { name: 'engineCc', label: 'Engine capacity (cc)', type: 'number', min: 1 },
            { name: 'color', label: 'Exterior colour', type: 'text', maxLength: 60 },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'fuel', label: 'Fuel type', type: 'select', options: adminOptions(SALE_FUELS) },
            { name: 'transmission', type: 'select', options: adminOptions(SALE_TRANSMISSIONS) },
            { name: 'condition', label: 'Vehicle condition', type: 'select', options: adminOptions(SALE_CONDITIONS) },
          ],
        },
      ],
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Primary photo',
      admin: { description: 'Shown on the listing card and first in the gallery.' },
    },
    {
      name: 'gallery',
      label: 'More photos',
      type: 'array',
      admin: { description: 'Drag rows to change the order.' },
      fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }],
    },
    { name: 'description', type: 'textarea', localized: true, maxLength: 6000 },
    {
      name: 'features',
      type: 'array',
      admin: { description: 'Confirmed features only' },
      // Not required per language: an English-only feature must not block saving the Bangla text.
      fields: [{ name: 'label', type: 'text', localized: true }],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Draft (hidden)', value: 'draft' },
        { label: 'Available (published)', value: 'available' },
        { label: 'Reserved (published)', value: 'reserved' },
        { label: 'Sold (published, marked Sold)', value: 'sold' },
        { label: 'Unpublished / archived (hidden)', value: 'unpublished' },
      ],
      admin: { position: 'sidebar', description: 'Publishes, hides, reserves or marks the car as sold.' },
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Shown first on the Buy a Car page.' },
    },
    {
      name: 'viewingAvailable',
      label: 'Accept viewing / test-drive requests',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
  ],
}
