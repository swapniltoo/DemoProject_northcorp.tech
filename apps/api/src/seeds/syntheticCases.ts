import { randomUUID } from "node:crypto";

import type { OnboardingCase } from "@reviewer/shared";

const now = new Date().toISOString();

export const syntheticCases: OnboardingCase[] = [
  {
    id: randomUUID(),
    title: "Low-risk consultant onboarding",
    summary:
      "Synthetic case for a UK-based consultant with complete documentation and low risk indicators.",
    createdAt: now,
    customerProfile: {
      customerType: "individual",
      fullName: "Amelia Stone",
      email: "amelia.stone.synthetic@example.test",
      phone: "+44 7700 900111",
      dateOfBirth: "1992-02-18",
      nationality: "British",
      residencyCountry: "United Kingdom"
    },
    identityDetails: {
      governmentIdType: "Passport",
      governmentIdNumber: "SYN-GB-AMS-8821",
      taxId: "SYN-TAX-8821"
    },
    addressDetails: {
      line1: "18 Harbor Lane",
      city: "Bristol",
      postalCode: "BS1 4DJ",
      country: "United Kingdom"
    },
    economicProfile: {
      status: "self-employed",
      employerOrCompany: "Stone Advisory Ltd",
      title: "Principal Consultant",
      annualIncome: 98000,
      industry: "Technology Consulting"
    },
    supportingDocuments: [
      {
        id: randomUUID(),
        type: "Passport",
        reference: "DOC-PASS-1001",
        status: "provided",
        extractedName: "Amelia Stone",
        issuedCountry: "United Kingdom"
      },
      {
        id: randomUUID(),
        type: "Proof of Address",
        reference: "DOC-ADDR-1001",
        status: "provided",
        extractedAddress: "18 Harbor Lane",
        issuedCountry: "United Kingdom"
      },
      {
        id: randomUUID(),
        type: "Income Evidence",
        reference: "DOC-INCOME-1001",
        status: "provided",
        issuedCountry: "United Kingdom"
      }
    ],
    riskIndicators: [{ code: "RESIDENCY_MATCH", severity: "low", notes: "Residency aligns with documents." }]
  },
  {
    id: randomUUID(),
    title: "Address inconsistency and missing document",
    summary:
      "Synthetic case with a missing income document and an address mismatch to trigger manual review.",
    createdAt: now,
    customerProfile: {
      customerType: "individual",
      fullName: "Noah Patel",
      email: "noah.patel.synthetic@example.test",
      phone: "+1 202 555 0148",
      dateOfBirth: "1988-11-04",
      nationality: "Canadian",
      residencyCountry: "Canada"
    },
    identityDetails: {
      governmentIdType: "Driver License",
      governmentIdNumber: "SYN-CA-NP-2041"
    },
    addressDetails: {
      line1: "77 Cedar Avenue",
      city: "Toronto",
      postalCode: "M5V 2T6",
      country: "Canada"
    },
    economicProfile: {
      status: "employed",
      employerOrCompany: "Northwind Analytics",
      title: "Operations Manager",
      annualIncome: 72000,
      industry: "Logistics"
    },
    supportingDocuments: [
      {
        id: randomUUID(),
        type: "Driver License",
        reference: "DOC-ID-2001",
        status: "provided",
        extractedName: "Noah Patel",
        issuedCountry: "Canada"
      },
      {
        id: randomUUID(),
        type: "Proof of Address",
        reference: "DOC-ADDR-2001",
        status: "provided",
        extractedAddress: "79 Cedar Avenue",
        issuedCountry: "Canada"
      },
      {
        id: randomUUID(),
        type: "Income Evidence",
        reference: "DOC-INCOME-2001",
        status: "missing",
        issuedCountry: "Canada"
      }
    ],
    riskIndicators: [
      { code: "ADDR_MISMATCH", severity: "medium", notes: "Proof of address does not match declared address." },
      { code: "MISSING_INCOME_DOC", severity: "medium", notes: "Income evidence unavailable at intake." }
    ]
  },
  {
    id: randomUUID(),
    title: "High-risk politically exposed synthetic scenario",
    summary:
      "Synthetic case with elevated risk indicators and a transient document-agent failure directive for demo purposes.",
    createdAt: now,
    customerProfile: {
      customerType: "individual",
      fullName: "Lina Marquez",
      email: "lina.marquez.synthetic@example.test",
      phone: "+34 600 123 123",
      dateOfBirth: "1979-07-23",
      nationality: "Spanish",
      residencyCountry: "Spain"
    },
    identityDetails: {
      governmentIdType: "National ID",
      governmentIdNumber: "SYN-ES-LM-7782",
      taxId: "SYN-ES-TAX-7782"
    },
    addressDetails: {
      line1: "4 Calle Aurora",
      city: "Madrid",
      postalCode: "28013",
      country: "Spain"
    },
    economicProfile: {
      status: "director",
      employerOrCompany: "Marquez Infrastructure Holdings",
      title: "Board Director",
      annualIncome: 310000,
      industry: "Infrastructure"
    },
    supportingDocuments: [
      {
        id: randomUUID(),
        type: "National ID",
        reference: "DOC-ID-3001",
        status: "provided",
        extractedName: "Lina Marquez",
        issuedCountry: "Spain"
      },
      {
        id: randomUUID(),
        type: "Proof of Address",
        reference: "DOC-ADDR-3001",
        status: "provided",
        extractedAddress: "4 Calle Aurora",
        issuedCountry: "Spain"
      },
      {
        id: randomUUID(),
        type: "Income Evidence",
        reference: "DOC-INCOME-3001",
        status: "unreadable",
        issuedCountry: "Spain"
      }
    ],
    riskIndicators: [
      { code: "PEP_MATCH", severity: "high", notes: "Synthetic politically exposed profile marker." },
      { code: "COMPLEX_STRUCTURE", severity: "medium", notes: "Synthetic corporate ownership structure complexity." }
    ],
    simulation: {
      transientFailures: ["document-completeness"],
      incompleteOutputs: ["identity-consistency"]
    }
  }
];