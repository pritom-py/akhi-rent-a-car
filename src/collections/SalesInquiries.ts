import type { CollectionConfig } from 'payload'
import { isLoggedIn, isSuperAdmin } from '../server/access'

/** Purchase enquiries. Rental booking requests live in their own "Inquiries" collection. */
export const SalesInquiries: CollectionConfig = {
  slug: 'sales-inquiries',
  labels: { singular: 'Sales Inquiry', plural: 'Sales Inquiries' },
  admin: {
    useAsTitle: 'name',
    group: 'Car Sales',
    description: 'Purchase enquiries from the “Buy a Car” pages. Rental bookings are under Leads → Inquiries.',
    defaultColumns: ['name', 'phone', 'vehicle', 'viewingRequested', 'status', 'createdAt'],
    listSearchableFields: ['name', 'phone', 'email', 'vehicleTitle'],
  },
  access: {
    // Visitors submit through the website's server action, which validates and
    // rate-limits. The public REST API can neither create nor read these.
    create: isLoggedIn,
    read: isLoggedIn,
    update: isLoggedIn,
    delete: isSuperAdmin,
  },
  defaultSort: '-createdAt',
  fields: [
    {
      name: 'vehicle',
      type: 'relationship',
      relationTo: 'sales-cars',
      index: true,
      admin: { description: 'Empty for general enquiries.' },
    },
    {
      name: 'vehicleTitle',
      label: 'Vehicle at time of enquiry',
      type: 'text',
      admin: { readOnly: true, description: 'Kept even if the listing is later deleted.' },
    },
    { name: 'name', type: 'text', required: true, maxLength: 120 },
    { name: 'phone', type: 'text', required: true, index: true, maxLength: 40 },
    { name: 'email', type: 'email' },
    {
      name: 'contactMethod',
      label: 'Preferred contact method',
      type: 'select',
      required: true,
      defaultValue: 'phone',
      options: [
        { label: 'Phone call', value: 'phone' },
        { label: 'WhatsApp', value: 'whatsapp' },
        { label: 'Email', value: 'email' },
      ],
    },
    { name: 'viewingRequested', label: 'Viewing / test drive requested', type: 'checkbox', defaultValue: false },
    { name: 'viewingDate', label: 'Preferred viewing date', type: 'date' },
    { name: 'message', type: 'textarea', maxLength: 2500 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Completed', value: 'completed' },
        { label: 'Closed', value: 'closed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'internalNotes',
      type: 'textarea',
      maxLength: 5000,
      admin: { description: 'Visible to staff only. Customers never see this.' },
    },
  ],
}
