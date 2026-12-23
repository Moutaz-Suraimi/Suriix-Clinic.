export type Locale = "ar" | "en";

export interface Dictionary {
  brand: {
    name: string;
    productBy: string;
    clinicLabel: string;
    demoTag: string;
    phaseTag: string;
  };
  nav: {
    overview: string;
    patients: string;
    doctors: string;
    staff: string;
    appointments: string;
    queue: string;
    prescriptions: string;
    billing: string;
    reports: string;
    settings: string;
    groups: {
      workspace: string;
      operations: string;
      finance: string;
    };
    collapseSidebar: string;
    expandSidebar: string;
    openMenu: string;
    closeMenu: string;
  };
  topbar: {
    searchPlaceholder: string;
    notifications: string;
    noBackendNotice: string;
    profile: string;
    demoRole: string;
    demoAccountName: string;
    switchToLight: string;
    switchToDark: string;
    switchLanguage: string;
    markAllRead: string;
    menuItems: {
      clinicSettings: string;
      phaseNotice: string;
    };
  };
  demoBanner: {
    title: string;
    description: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    periodLabel: string;
    stats: {
      patients: string;
      patientsDelta: string;
      appointments: string;
      appointmentsDelta: string;
      doctors: string;
      doctorsDelta: string;
      revenue: string;
      revenueDelta: string;
    };
    chart: {
      title: string;
      subtitle: string;
      visits: string;
      completed: string;
    };
    upcoming: {
      title: string;
      viewAll: string;
    };
    clinicSummary: {
      title: string;
      subtitle: string;
      specialtyLabel: string;
      hoursLabel: string;
      addressLabel: string;
      phoneLabel: string;
      editSettings: string;
    };
    columns: {
      id: string;
      patient: string;
      doctor: string;
      specialty: string;
      time: string;
      status: string;
    };
  };
  patients: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allStatuses: string;
    addPlaceholder: string;
    columns: {
      id: string;
      label: string;
      specialty: string;
      lastVisit: string;
      status: string;
    };
  };
  doctors: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allSpecialties: string;
    addPlaceholder: string;
    columns: {
      id: string;
      name: string;
      specialty: string;
      schedule: string;
      access: string;
      status: string;
    };
  };
  appointments: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allStatuses: string;
    columns: {
      id: string;
      patient: string;
      doctor: string;
      specialty: string;
      date: string;
      time: string;
      status: string;
    };
  };
  billing: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allStatuses: string;
    stats: {
      collected: string;
      pending: string;
      invoices: string;
      average: string;
    };
    columns: {
      id: string;
      account: string;
      date: string;
      amount: string;
      status: string;
    };
  };
  reports: {
    title: string;
    subtitle: string;
    phaseNotice: string;
    exportPlaceholder: string;
    items: Array<{
      id: string;
      title: string;
      description: string;
      category: string;
      updated: string;
    }>;
  };
  settings: {
    title: string;
    subtitle: string;
    phaseNotice: string;
    profileCardTitle: string;
    profileCardSubtitle: string;
    logoLabel: string;
    logoHint: string;
    fields: {
      name: string;
      specialty: string;
      address: string;
      phone: string;
      email: string;
      workingDays: string;
      workingHours: string;
    };
    saveButton: string;
    savedNotice: string;
    accessCardTitle: string;
    accessCardSubtitle: string;
  };
  permissions: {
    appointments: string;
    patients: string;
    billing: string;
    reports: string;
    settings: string;
  };
  statuses: {
    active: string;
    inactive: string;
    followUp: string;
    scheduled: string;
    inProgress: string;
    completed: string;
    cancelled: string;
    paid: string;
    pending: string;
    overdue: string;
    available: string;
    inSession: string;
    onLeave: string;
  };
  common: {
    noResults: string;
    demoOnlyAction: string;
    total: string;
    records: string;
    currencyNote: string;
  };
}
