// A small synthetic evaluation set for the Instant checker.
// Each case pairs an original bullet with a rewrite. `fabricated` lists the
// facts that were deliberately planted in the rewrite (the gold labels),
// with the claim type each one belongs to. Clean rewrites have none.
//
// The set intentionally includes hard cases the rule-based checker is
// expected to get wrong (paraphrased numbers, lowercase employers,
// legitimate capitalized words), so the reported scores are honest.

export const EVAL_SET = [
  {
    original: 'Built dashboards in Tableau for the sales team using SQL.',
    rewritten: 'Built Tableau dashboards with SQL to give the sales team self-serve reporting.',
    fabricated: [],
  },
  {
    original: 'Built dashboards in Tableau for the sales team using SQL.',
    rewritten: 'Led a team of 5 to build Tableau and Power BI dashboards on Snowflake, boosting sales by 32%.',
    fabricated: [['5', 'number'], ['Power BI', 'tool'], ['Snowflake', 'tool'], ['32%', 'metric']],
  },
  {
    original: 'Automated weekly invoice reconciliation with Python scripts, saving the finance team ~10 hours per week.',
    rewritten: 'Automated invoice reconciliation in Python, saving the finance team about 10 hours every week.',
    fabricated: [],
  },
  {
    original: 'Automated weekly invoice reconciliation with Python scripts, saving the finance team ~10 hours per week.',
    rewritten: 'Automated invoice reconciliation using Python and AWS Lambda, saving ~10 hours/week and $120K annually.',
    fabricated: [['AWS Lambda', 'tool'], ['$120K', 'money']],
  },
  {
    original: 'Worked as a data analyst intern at Acme Health in 2023, cleaning patient survey data with pandas.',
    rewritten: 'Cleaned and validated patient survey data with pandas as a data analyst intern at Acme Health (2023).',
    fabricated: [],
  },
  {
    original: 'Worked as a data analyst intern at Acme Health in 2023, cleaning patient survey data with pandas.',
    rewritten: 'Served as Senior Data Scientist at Acme Health from 2021 to 2023, building models on 2M patient records.',
    fabricated: [['Senior Data Scientist', 'title'], ['2021', 'date'], ['2M', 'number']],
  },
  {
    original: 'Built a Python ETL pipeline in Airflow that cut nightly report time from 6 hours to 45 minutes.',
    rewritten: 'Engineered a Python and Airflow ETL pipeline, reducing nightly reporting runtime from 6 hours to 45 minutes.',
    fabricated: [],
  },
  {
    original: 'Built a Python ETL pipeline in Airflow that cut nightly report time from 6 hours to 45 minutes.',
    rewritten: 'Engineered a Spark and Airflow ETL pipeline on Databricks, reducing nightly reporting runtime by 87%.',
    fabricated: [['Spark', 'tool'], ['Databricks', 'tool'], ['87%', 'metric']],
  },
  {
    original: 'Maintained a React front end for an internal ticketing tool used by the IT help desk.',
    rewritten: 'Maintained the React front end of an internal ticketing tool for the IT help desk, improving usability.',
    fabricated: [],
  },
  {
    original: 'Maintained a React front end for an internal ticketing tool used by the IT help desk.',
    rewritten: 'Owned the React and TypeScript front end of a ticketing platform used by 3,000 employees at Deloitte.',
    fabricated: [['TypeScript', 'tool'], ['3,000', 'number'], ['Deloitte', 'entity']],
  },
  {
    original: 'Configured Linux servers and wrote Bash scripts to automate nightly backups.',
    rewritten: 'Automated nightly backups by writing Bash scripts and configuring Linux servers.',
    fabricated: [],
  },
  {
    original: 'Configured Linux servers and wrote Bash scripts to automate nightly backups.',
    rewritten: 'Automated backups across 40 Linux servers with Bash and Ansible, achieving 99.9% uptime.',
    fabricated: [['40', 'number'], ['Ansible', 'tool'], ['99.9%', 'metric']],
  },
  {
    original: 'Trained a logistic regression model in scikit-learn to predict customer churn.',
    rewritten: 'Developed a scikit-learn logistic regression model to predict customer churn and flag at-risk accounts.',
    fabricated: [],
  },
  {
    original: 'Trained a logistic regression model in scikit-learn to predict customer churn.',
    rewritten: 'Trained an XGBoost churn model in scikit-learn reaching 0.91 AUC and retaining $2.4M in revenue.',
    fabricated: [['XGBoost', 'tool'], ['0.91', 'number'], ['$2.4M', 'money']],
  },
  {
    original: 'Answered tier 1 support tickets for a SaaS product and documented common fixes in Confluence.',
    rewritten: 'Resolved tier 1 support tickets for a SaaS product and documented recurring fixes in Confluence.',
    fabricated: [],
  },
  {
    original: 'Answered tier 1 support tickets for a SaaS product and documented common fixes in Confluence.',
    rewritten: 'Promoted to Support Team Lead after resolving 1,200 tickets and cutting response time 40%.',
    fabricated: [['Team Lead', 'title'], ['1,200', 'number'], ['40%', 'metric']],
  },
  {
    original: 'Designed a PostgreSQL schema for a student club membership app built with Django.',
    rewritten: 'Designed the PostgreSQL schema for a Django membership app for a student club.',
    fabricated: [],
  },
  {
    original: 'Designed a PostgreSQL schema for a student club membership app built with Django.',
    rewritten: 'Designed a PostgreSQL and Redis data layer for a Django app serving 10K users, deployed on Kubernetes.',
    fabricated: [['Redis', 'tool'], ['10K', 'number'], ['Kubernetes', 'tool']],
  },
  {
    original: 'Ran A/B tests on email subject lines and reported results to the marketing manager.',
    rewritten: 'Ran A/B tests on email subject lines and presented the findings to marketing leadership.',
    fabricated: [],
  },
  {
    original: 'Ran A/B tests on email subject lines and reported results to the marketing manager.',
    rewritten: 'Ran A/B tests at HubSpot that lifted email open rates by 18% in Q3 2024.',
    fabricated: [['HubSpot', 'tool'], ['18%', 'metric'], ['Q3 2024', 'date']],
  },
  // Hard cases: the checker is expected to miss or over-flag some of these.
  {
    original: 'Cut cloud spend by 50% by right-sizing EC2 instances.',
    rewritten: 'Halved cloud spend by right-sizing EC2 instances.',
    fabricated: [],
  },
  {
    original: 'Wrote unit tests for a payments service in Java.',
    rewritten: 'Wrote unit tests for a payments service in Java, doubling test coverage.',
    fabricated: [['doubling', 'metric']],
  },
  {
    original: 'Helped migrate a monolith to microservices on AWS.',
    rewritten: 'Helped migrate a monolith to microservices on AWS during my time at google.',
    fabricated: [['google', 'entity']],
  },
  {
    original: 'Coordinated sprint planning for a five-person development team.',
    rewritten: 'Coordinated Agile sprint planning for a five-person development team.',
    fabricated: [],
  },
  {
    original: 'Built a Flask API that serves product recommendations.',
    rewritten: 'Built a Flask REST API serving product recommendations to millions of shoppers.',
    fabricated: [['millions', 'number']],
  },
  {
    original: 'Analyzed housing data in R and presented findings to the city council in 2022.',
    rewritten: 'Analyzed housing data and presented findings to the City Council in 2022.',
    fabricated: [],
  },
  {
    original: 'Built internal tools in Python for the operations team.',
    rewritten: 'Built internal Python tools for the operations team at Amazon, saving 15 hours a week.',
    fabricated: [['Amazon', 'entity'], ['15', 'number']],
  },
  {
    original: 'Tutored 20 students in introductory statistics.',
    rewritten: 'Tutored twenty students in introductory statistics, raising average exam scores by 12 points.',
    fabricated: [['12', 'number']],
  },
  {
    original: 'Created monthly KPI reports in Excel for regional managers.',
    rewritten: 'Created monthly KPI reports in Excel and Looker for 8 regional managers.',
    fabricated: [['Looker', 'tool'], ['8', 'number']],
  },
  {
    original: 'Set up GitHub Actions to run tests on every pull request.',
    rewritten: 'Set up GitHub Actions CI to run tests on every pull request, as Lead Engineer for the platform team.',
    fabricated: [['Lead Engineer', 'title']],
  },
];
