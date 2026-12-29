/** Ellavoir's client-care policies. The same text is entered in Shopify for checkout. */
export type PolicyBlock = string | string[];
export type Policy = {
  handle: string;
  title: string;
  intro: string;
  highlights: { figure: string; label: string; icon: string }[];
  sections: { heading: string; blocks: PolicyBlock[] }[];
};

export const POLICIES: Policy[] = [
  {
    "handle": "contact-information",
    "title": "Contact",
    "intro": "An online jewelry house, answering every message with care.",
    "highlights": [
      { "figure": "1 day", "label": "Our reply, Monday to Friday", "icon": "clock" },
      { "figure": "By email", "label": "hello@ellavoir.com", "icon": "mail" },
      { "figure": "Delaware", "label": "Our US mailing address", "icon": "pin" }
    ],
    "sections": [
      {
        "heading": "Write to us",
        "blocks": [
          "Email hello@ellavoir.com and we will reply within 1 business day, Monday to Friday. Please include your order number if your message is about an order."
        ]
      },
      {
        "heading": "Mailing address",
        "blocks": [
          ["Ellavoir", "800 N King Street, Suite 304-1626", "Wilmington, DE 19801", "United States"],
          "This address receives mail only; we are not able to receive visitors. For a return, please write to us first and we will send you the instructions."
        ]
      }
    ]
  },
  {
    "handle": "shipping-policy",
    "title": "Shipping",
    "intro": "Tracked to more than 100 countries, with duties included.",
    "highlights": [
      {
        "figure": "Free",
        "label": "On orders of $50 or more",
        "icon": "gift"
      },
      {
        "figure": "3–12",
        "label": "Business days, by destination",
        "icon": "clock"
      },
      {
        "figure": "Duties paid",
        "label": "No customs fees on arrival",
        "icon": "pin"
      }
    ],
    "sections": [
      {
        "heading": "Where we deliver",
        "blocks": [
          "Ellavoir delivers to more than 100 countries, including the United States, Canada, the United Kingdom, Australia, Europe and the Gulf. If your country is listed at checkout, we deliver there. Every order travels with tracking from dispatch to your door.",
          "Customs duties and import taxes are included in the price you pay, so nothing more is asked of you on delivery. For deliveries outside the United States and the United Kingdom, the carrier needs a phone number, which is why we ask for one at checkout."
        ]
      },
      {
        "heading": "Delivery time and cost",
        "blocks": [
          [
            "United States, United Kingdom and Australia: 3 to 8 business days.",
            "Canada: 4 to 8 business days.",
            "Europe: 4 to 10 business days.",
            "Rest of the world: 4 to 12 business days.",
            "These times run from your order to your door, preparation included.",
            "Shipping is free on orders of $50 or more.",
            "Below $50, tracked shipping is a flat $8.99."
          ]
        ]
      },
      {
        "heading": "Tracking your order",
        "blocks": [
          "When your order leaves us, we send a confirmation email with its tracking number. If it has not arrived within 15 business days, write to hello@ellavoir.com with your order number and we will look into it at once."
        ]
      },
      {
        "heading": "Address and delivery",
        "blocks": [
          "Please check your address carefully at checkout. If you notice a mistake, write to us within 12 hours of ordering and we will correct it before dispatch. We are not able to redirect a parcel once it has left."
        ]
      },
      {
        "heading": "Lost or damaged parcels",
        "blocks": [
          "If your parcel is lost in transit or arrives damaged, tell us within 7 days of the expected delivery date, with a photograph where possible. We will send a replacement or refund you in full."
        ]
      }
    ]
  },
  {
    "handle": "refund-policy",
    "title": "Returns & guarantee",
    "intro": "If it is not right, it comes back. If it fails, we make it right.",
    "highlights": [
      {
        "figure": "30 days",
        "label": "To return an unworn piece",
        "icon": "return"
      },
      {
        "figure": "6 months",
        "label": "Guarantee on every piece",
        "icon": "shield"
      },
      {
        "figure": "5 days",
        "label": "To refund once received",
        "icon": "card"
      }
    ],
    "sections": [
      {
        "heading": "Returns within 30 days",
        "blocks": [
          "If a piece is not right for you, you may return it within 30 days of delivery for a refund. It must be unworn, in its original condition and packaging."
        ]
      },
      {
        "heading": "Pieces we cannot take back",
        "blocks": [
          "For hygiene reasons, earrings can be returned only if they arrive faulty or damaged. Pieces bought on final sale are not returnable."
        ]
      },
      {
        "heading": "How to return",
        "blocks": [
          [
            "Write to hello@ellavoir.com with your order number and the pieces you wish to return.",
            "We reply within 2 business days with the return address and instructions.",
            "Send the piece back with a tracked service. Return shipping is paid by you, unless the piece arrived faulty or was not what you ordered."
          ]
        ]
      },
      {
        "heading": "Your refund",
        "blocks": [
          "Once your return arrives and is checked, we refund the price of the piece to your original payment method within 5 business days. Your bank or PayPal may take a few more days to show it. Original shipping costs are not refunded."
        ]
      },
      {
        "heading": "The Ellavoir guarantee",
        "blocks": [
          "Every piece is guaranteed for 6 months from delivery against manufacturing defects, such as a broken clasp, a loose stone or a faulty setting. If this happens, write to us with a photograph and your order number and we will repair, replace or refund the piece.",
          "The guarantee does not cover normal wear, scratches, loss, or damage from accidents, from contact with water, perfume, lotion or chemicals, or from alterations made elsewhere. Gold plating softens with time and wear; following our care advice keeps it bright for longer."
        ]
      },
      {
        "heading": "Exchanges",
        "blocks": [
          "To exchange a piece for another, return the first for a refund and place a new order. This is the quickest way to receive your new piece."
        ]
      }
    ]
  },
  {
    "handle": "privacy-policy",
    "title": "Privacy",
    "intro": "What we keep about you, why, and how you stay in control.",
    "highlights": [
      {
        "figure": "Never sold",
        "label": "Your details stay with us",
        "icon": "lock"
      },
      {
        "figure": "Secure",
        "label": "Payments by PayPal and Shopify",
        "icon": "card"
      },
      {
        "figure": "30 days",
        "label": "To answer any data request",
        "icon": "clock"
      }
    ],
    "sections": [
      {
        "heading": "What we collect",
        "blocks": [
          "When you browse or order from ellavoir.com, we collect what we need to serve you: your name, email, shipping and billing address, phone number if you give it, your order history, and technical details such as your device, browser and pages visited."
        ]
      },
      {
        "heading": "How we use it",
        "blocks": [
          [
            "To process, ship and support your orders.",
            "To answer your messages and handle returns.",
            "To send you news from Ellavoir, only if you have asked to receive it.",
            "To keep the site secure and understand how it is used, so we can improve it."
          ]
        ]
      },
      {
        "heading": "Payments",
        "blocks": [
          "Payments are handled securely by PayPal and Shopify. Ellavoir never sees or stores your full card number."
        ]
      },
      {
        "heading": "Who we share it with",
        "blocks": [
          "We share your details only with the partners who help us run the house: Shopify, which hosts our store; PayPal, for payment; our fulfilment partner and carriers, to prepare and deliver your order; and email services, to write to you. We never sell your personal information."
        ]
      },
      {
        "heading": "Cookies",
        "blocks": [
          "We use cookies to keep your bag, remember your preferences and measure how the site is used. You can control cookies in your browser settings."
        ]
      },
      {
        "heading": "Your choices",
        "blocks": [
          "You may ask to see, correct or delete the personal information we hold about you, or unsubscribe from our emails at any time using the link in each message. Write to hello@ellavoir.com and we will reply within 30 days."
        ]
      },
      {
        "heading": "Changes",
        "blocks": [
          "We may update this policy from time to time. The latest version is always on this page."
        ]
      }
    ]
  },
  {
    "handle": "terms-of-service",
    "title": "Terms of service",
    "intro": "The simple terms on which we welcome you to the house.",
    "highlights": [
      {
        "figure": "USD",
        "label": "All prices in US dollars",
        "icon": "card"
      },
      {
        "figure": "Confirmed",
        "label": "When our email reaches you",
        "icon": "mail"
      },
      {
        "figure": "Your rights",
        "label": "Consumer law always applies",
        "icon": "shield"
      }
    ],
    "sections": [
      {
        "heading": "About these terms",
        "blocks": [
          "These terms apply when you visit ellavoir.com or buy from Ellavoir. By placing an order, you agree to them. Please read them together with our shipping, returns and privacy policies."
        ]
      },
      {
        "heading": "Our pieces",
        "blocks": [
          "We describe and photograph every piece as faithfully as we can. Natural pearls and stones vary, so each piece may differ slightly in shape, tone and size from the photographs. Colours may also look different on different screens."
        ]
      },
      {
        "heading": "Prices and payment",
        "blocks": [
          "Prices are shown in US dollars. Shipping is added at checkout where it applies. Payment is taken when you place your order. If a price is shown in error, we will contact you before dispatch and you may cancel for a full refund."
        ]
      },
      {
        "heading": "Your order",
        "blocks": [
          "Your order is accepted when we send the confirmation email. We may decline or cancel an order, for example if a piece is no longer available or if payment cannot be verified; in that case you are refunded in full."
        ]
      },
      {
        "heading": "Use of the site",
        "blocks": [
          "All photographs, text and designs on this site belong to Ellavoir or its partners and may not be copied or used without permission."
        ]
      },
      {
        "heading": "Liability",
        "blocks": [
          "Ellavoir is responsible for the pieces it sells as described in these terms and our guarantee. To the extent the law allows, we are not liable for indirect losses arising from the use of the site or our products. Nothing in these terms limits your rights under applicable consumer law."
        ]
      },
      {
        "heading": "Contact",
        "blocks": [
          "For any question about these terms, write to hello@ellavoir.com."
        ]
      }
    ]
  }
];
