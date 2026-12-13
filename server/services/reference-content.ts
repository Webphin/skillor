// Server-only development reference records. Never use this repository outside the isolated review.
import {searchRecords, type PublicRecord} from '../../shared/site/discovery.ts'
export type ReferenceRecord=PublicRecord & {body:readonly string[];download?:string}
export const referenceRecords: readonly ReferenceRecord[] = [
  {
    "type": "course",
    "publicId": "00000001-9d04-4a17-8b01-54d001d00401",
    "slug": "business-finance",
    "title": "Business finance essentials",
    "summary": "Learn to distinguish revenue, profit and cash flow.",
    "classification": [
      "Finance"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "open",
    "body": [
      "A business can earn a profit without collecting cash immediately. This course introduces the income statement, cash-flow timing and decisions about working capital.",
      "Start with the introductory lesson, then compare cash collections and payment obligations in the practice lesson."
    ]
  },
  {
    "type": "lesson",
    "publicId": "00000002-9d04-4a17-8b01-54d001d00401",
    "slug": "profit-and-cash-flow",
    "title": "Profit and cash flow",
    "summary": "Compare accounting profit with actual cash movements.",
    "classification": [
      "Finance"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "open",
    "body": [
      "A credit sale increases revenue but may not increase cash until the customer pays. Profit measures revenue less expenses; cash flow measures money moving in and out.",
      "Example: a business invoices ₹100,000 and pays ₹75,000 in costs. If it collects ₹60,000 this month, profit is ₹25,000, but these cash flows produce a ₹15,000 shortfall. Explain why a profitable business may still need working capital."
    ],
    "coursePublicId": "00000001-9d04-4a17-8b01-54d001d00401"
  },
  {
    "type": "lesson",
    "publicId": "00000003-9d04-4a17-8b01-54d001d00401",
    "slug": "working-capital-practice",
    "title": "Working capital practice",
    "summary": "Apply cash timing to a practical business decision.",
    "classification": [
      "Finance"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "authenticated",
    "body": [
      "Assume opening cash of ₹20,000, customer receipts of ₹60,000, supplier payments of ₹50,000 and salaries of ₹25,000. Calculate ending cash and identify a timing risk.",
      "Ending cash is ₹5,000. Consider whether delaying a discretionary purchase or improving collections would provide a safer buffer. Explain the trade-offs rather than assuming one correct response."
    ],
    "coursePublicId": "00000001-9d04-4a17-8b01-54d001d00401"
  },
  {
    "type": "article",
    "publicId": "00000004-9d04-4a17-8b01-54d001d00401",
    "slug": "profit-versus-cash",
    "title": "Why profit and cash are different",
    "summary": "Understand the distinction using a simple business case.",
    "classification": [
      "Finance"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "open",
    "body": [
      "Profit reflects economic performance during a period, while cash flow reflects the timing of receipts and payments.",
      "A retailer may show a positive margin while cash is tied up in unsold inventory. Evaluate both statements before deciding whether the business can afford expansion."
    ]
  },
  {
    "type": "article",
    "publicId": "00000005-9d04-4a17-8b01-54d001d00401",
    "slug": "customer-segments",
    "title": "Understanding customer segments",
    "summary": "Explore how segmentation supports business decisions.",
    "classification": [
      "Marketing"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "open",
    "body": [
      "A segment groups customers with similar needs or behaviours. Useful segmentation helps a business choose a relevant product, message and distribution channel.",
      "Consider a training provider serving working professionals and full-time students. Compare their scheduling needs and evaluate how the service might respond."
    ]
  },
  {
    "type": "career",
    "publicId": "00000006-9d04-4a17-8b01-54d001d00401",
    "slug": "financial-analyst",
    "title": "Financial analyst",
    "summary": "Explore typical analysis tasks and skills.",
    "classification": [
      "Finance"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "open",
    "body": [
      "Financial analysts interpret financial statements, build models and communicate findings. A role may involve forecasting, budgeting or evaluating business performance.",
      "Practice interpreting a simple profit and loss statement. Explain the assumptions behind your conclusions, and communicate uncertainty clearly."
    ]
  },
  {
    "type": "project",
    "publicId": "00000007-9d04-4a17-8b01-54d001d00401",
    "slug": "monthly-budget",
    "title": "Build a monthly business budget",
    "summary": "Practise estimating revenue, costs and cash requirements.",
    "classification": [
      "Finance"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "authenticated",
    "body": [
      "Create a monthly budget with expected revenue, variable costs and fixed costs. Compare the base case against a 10% reduction in sales.",
      "Deliver a table with assumptions and a short explanation of which expenses are flexible. Discuss the difference between profitability and cash availability."
    ]
  },
  {
    "type": "webinar",
    "publicId": "00000008-9d04-4a17-8b01-54d001d00401",
    "slug": "business-decisions",
    "title": "Business decision-making workshop",
    "summary": "Explore the structure of a learning workshop.",
    "classification": [
      "Management"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "open",
    "body": [
      "Reference workshop outline: identify a business problem, examine relevant evidence, compare alternatives and communicate a recommendation.",
      "This is development reference content, not a scheduled event. No live meeting or registration is advertised."
    ]
  },
  {
    "type": "resource",
    "publicId": "00000009-9d04-4a17-8b01-54d001d00401",
    "slug": "cash-flow-worksheet",
    "title": "Cash flow worksheet",
    "summary": "A practical CSV worksheet for tracking receipts and payments.",
    "classification": [
      "Finance"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "open",
    "body": [
      "Use this worksheet to estimate cash movements. Enter opening cash, receipts and payments; ending cash equals opening cash plus receipts minus payments.",
      "The example figures are illustrative. Replace them with your own assumptions and compare different scenarios."
    ],
    "download": "Month,Opening cash,Receipts,Payments,Ending cash\nJanuary,20000,60000,75000,5000\nFebruary,5000,90000,65000,30000\n"
  },
  {
    "type": "resource",
    "publicId": "00000010-9d04-4a17-8b01-54d001d00401",
    "slug": "budget-template",
    "title": "Monthly budget template",
    "summary": "A CSV starting point for a simple business budget.",
    "classification": [
      "Finance"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "open",
    "body": [
      "List expected revenue and expenses. Separate fixed costs from costs that change with sales.",
      "Use the difference between revenue and total expenses as a first estimate of profit, and prepare a separate cash forecast."
    ],
    "download": "Item,Planned amount,Actual amount\nRevenue,100000,\nVariable costs,40000,\nFixed costs,35000,\n"
  },
  {
    "type": "resource",
    "publicId": "00000011-9d04-4a17-8b01-54d001d00401",
    "slug": "customer-interview-guide",
    "title": "Customer interview guide",
    "summary": "A structured guide for exploring customer needs.",
    "classification": [
      "Marketing"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "open",
    "body": [
      "Ask open questions about current behaviour, unmet needs and the context in which the problem occurs. Avoid leading questions.",
      "Record observations separately from interpretations. Look for patterns before drawing conclusions."
    ],
    "download": "Question,Notes\nWhat problem are you trying to solve?,\nHow do you solve it today?,\nWhat works well?,\nWhat is difficult?,\n"
  },
  {
    "type": "career",
    "publicId": "00000012-9d04-4a17-8b01-54d001d00401",
    "slug": "marketing-specialist",
    "title": "Marketing specialist",
    "summary": "Explore customer research and campaign measurement.",
    "classification": [
      "Marketing"
    ],
    "publication": "published",
    "visibility": "development",
    "access": "open",
    "body": [
      "Marketing specialists research audiences, support campaigns and measure results. They need communication, analytical and planning skills.",
      "Compare two campaigns with different costs and outcomes. Explain which metrics matter for the campaign objective."
    ]
  }
]
export const referenceRepository = {
  async search(request: Parameters<typeof searchRecords>[1]) { return searchRecords(referenceRecords,request,true) },
  async detail() { return referenceRecords }
}
