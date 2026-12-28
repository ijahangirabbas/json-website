import React, { useState } from 'react';
import ToolingDetailModal from '../../pages/tools/components/ToolingDetailModal';
import type { JSONSchemaTool } from '../../pages/tools/JSONSchemaTool';

const mockTool: JSONSchemaTool = {
  name: 'Example Validator',
  description: 'Validates JSON Schema documents.',
  toolingTypes: ['validator'],
  source: 'https://example.com/source',
  homepage: 'https://example.com',
  license: 'MIT',
};

function ModalHarness() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type='button'
        data-testid='open-modal'
        onClick={() => setOpen(true)}
      >
        Open details
      </button>
      <button type='button' data-testid='background-control'>
        Background control
      </button>
      {open && (
        <ToolingDetailModal tool={mockTool} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}

const getDialogFocusableElements = (dialog: HTMLElement) => {
  return Array.from(
    dialog.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.getClientRects().length > 0);
};

describe('ToolingDetailModal accessibility', () => {
  beforeEach(() => {
    cy.mount(<ModalHarness />);
  });

  const openModal = () => {
    cy.get('[data-testid="open-modal"]').focus();
    cy.get('[data-testid="open-modal"]').click();
    cy.get('[role="dialog"]').should('be.visible');
  };

  it('exposes dialog semantics labelled by the tool title', () => {
    openModal();

    cy.get('[role="dialog"]')
      .should('have.attr', 'aria-modal', 'true')
      .and('have.attr', 'aria-labelledby', 'tooling-detail-modal-title');

    cy.get('#tooling-detail-modal-title')
      .should('have.prop', 'tagName', 'H2')
      .and('contain', mockTool.name);
  });

  it('gives the icon-only close button an accessible name', () => {
    openModal();

    cy.get('[role="dialog"]')
      .find('button[aria-label="Close modal"]')
      .should('have.attr', 'type', 'button')
      .find('svg')
      .should('have.attr', 'aria-hidden', 'true');
  });

  it('moves focus into the dialog when it opens', () => {
    openModal();

    cy.get('[role="dialog"]').then(($dialog) => {
      cy.focused().should(($focused) => {
        expect($dialog[0].contains($focused[0])).to.eq(true);
      });
    });
    cy.focused().should('have.attr', 'aria-label', 'Close modal');
  });

  it('traps Tab and Shift+Tab within the dialog', () => {
    openModal();

    cy.get('[role="dialog"]').then(($dialog) => {
      const focusableElements = getDialogFocusableElements($dialog[0]);
      expect(focusableElements.length).to.be.greaterThan(1);

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      cy.wrap(lastElement).focus();
      cy.realPress('Tab');
      cy.focused().should('have.attr', 'aria-label', 'Close modal');
      cy.wrap(firstElement).should('have.focus');

      cy.realPress(['Shift', 'Tab']);
      cy.wrap(lastElement).should('have.focus');
    });

    cy.get('[data-testid="background-control"]').should('not.have.focus');
    cy.get('[data-testid="open-modal"]').should('not.have.focus');
  });

  it('restores focus to the trigger when closed with Escape', () => {
    openModal();

    cy.realPress('Escape');

    cy.get('[role="dialog"]').should('not.exist');
    cy.focused().should('have.attr', 'data-testid', 'open-modal');
  });

  it('restores focus to the trigger when closed with the close button', () => {
    openModal();

    cy.get('button[aria-label="Close modal"]').click();

    cy.get('[role="dialog"]').should('not.exist');
    cy.focused().should('have.attr', 'data-testid', 'open-modal');
  });

  it('restores focus to the trigger when closed with the backdrop', () => {
    openModal();

    cy.get('[role="dialog"]').parent().find('.bg-black').click({ force: true });

    cy.get('[role="dialog"]').should('not.exist');
    cy.focused().should('have.attr', 'data-testid', 'open-modal');
  });
});
