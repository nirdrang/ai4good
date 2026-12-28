export const ACKNOWLEDGMENT_IDENTITY_COPY = {
  authorityStatement:
    'I attest that I have the authority to make this acknowledgment for my organisation — ' +
    'to bind it, to fund non-refundable AI credit purchases, and to accept services that ' +
    'carry no SLA.',
  sharedCredentialsProhibition:
    'Shared credentials are prohibited. Every acknowledgment is made by one named person ' +
    'under their own sign-in.',
  orgEmailRecommendation:
    'An organisation email address is recommended for the account that makes acknowledgments.',
} as const;

export const SAMPLE_DATA_AGREEMENT = {
  version: 'sample-data-files-v1',
  intro: 'This tool will handle sensitive personal data. ai4good and your volunteer will see this file.',
  statements: [
    'Add only sample, made-up or anonymized records. Do not add real records of the people you serve.',
    'After the tool is finished, your NGO connects the real data itself, in its own environment.',
    'If a file does contain real data, your NGO is responsible for that risk. ai4good does not check files for it.',
  ],
  agree: 'I understand and agree for our NGO.',
} as const;
