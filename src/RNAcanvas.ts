import { isLegacy } from './isLegacy';

import { Drawing } from '@rnacanvas/draw';

import type { DrawingElement } from './DrawingElement';

import { drawOnCanvas } from '@rnacanvas/draw.svg';

import { BackgroundColor } from './BackgroundColor';

import type { Nucleobase } from '@rnacanvas/draw';

import { MissingPrimaryBondsAdder } from '@rnacanvas/draw.bases.bonds';

import { InvertedStraightBondsHider } from '@rnacanvas/draw.bases.bonds';

import { CenteringScrollContainer } from './CenteringScrollContainer';

import { DrawingView } from './DrawingView';

import { KeyBinding } from '@rnacanvas/utilities';

import { ArrowKeyBindings } from './ArrowKeyBindings';
import { AltArrowKeyBindings } from './AltArrowKeyBindings';

import { PinchToScaleFeature } from '@rnacanvas/draw.svg.interact';

import { isJSON } from '@rnacanvas/utilities';

import { parseStructure } from '@rnacanvas/parse';

import { DotBracketDrawer } from '@rnacanvas/draw';

import { parseFASTA, isFASTA } from '@rnacanvas/parse';

import { isCT } from '@rnacanvas/ct';

import { CTDrawer } from '@rnacanvas/draw';

import { SchemaDrawer } from '@rnacanvas/draw';

import { EventfulSet } from '@rnacanvas/utilities';

import { LiveSVGElementHighlightings } from '@rnacanvas/draw.svg.highlight';

import { SearchHighlighting } from '@rnacanvas/draw.svg.highlight';

import { ClickSelectTool } from '@rnacanvas/draw.svg.interact';

import { SelectingRect } from '@rnacanvas/draw.svg.interact';

import { SelectedBases } from '@rnacanvas/draw.interact';

import { ConsecutiveBasesSelectingTool } from '@rnacanvas/draw.interact';

import { DraggingTool } from '@rnacanvas/draw.interact';

import { StartPage } from '@rnacanvas/start-page';

import { OpenButton } from '@rnacanvas/buttons';
import { OpenForm } from '@rnacanvas/forms.open';

import { SaveButton } from '@rnacanvas/buttons';

import { ExportButton } from '@rnacanvas/buttons';

import type { Form } from './Form';

import { FormsFronter } from './FormsFronter';

import { NewForm } from '@rnacanvas/forms.new';

import { LayoutForm } from '@rnacanvas/forms.layout';

import { EditForm } from '@rnacanvas/forms.edit';

import { ExportForm } from '@rnacanvas/forms.export';

import { FindForm } from '@rnacanvas/forms.find';

import { AboutButton } from '@rnacanvas/buttons';
import { AboutForm } from '@rnacanvas/forms.about';

import { Toolbar, ToolbarToggle } from '@rnacanvas/toolbar';

import { EditButton } from '@rnacanvas/buttons';

import { DownloadButton } from './DownloadButton';

import { DropHandler } from '@rnacanvas/drop-interface';
import { PasteHandler } from '@rnacanvas/paste-interface';

import { CopyHandler, CutHandler } from '@rnacanvas/copy-interface';

import { DownloadableFile } from '@rnacanvas/utilities';

import $ from 'jquery';

import { FiniteStack } from '@rnacanvas/utilities';

import { isString } from '@rnacanvas/value-check';

import { isNonNullObject } from '@rnacanvas/value-check';

import { isStringsArray } from '@rnacanvas/value-check';

import { isSVGGraphicsElementsArray } from '@rnacanvas/draw.svg';

import { v4 as uuidv4 } from 'uuid';

function isSVGGraphicsElement(value: unknown): value is SVGGraphicsElement {
  return value instanceof SVGGraphicsElement;
}

/**
 * An RNAcanvas app object that can be included as a component of a web page / app.
 */
export class RNAcanvas {
  declare ['constructor']: typeof RNAcanvas;

  /**
   * The actual DOM node of the RNAcanvas app object.
   *
   * Contains the entirety of the RNAcanvas app.
   */
  readonly domNode: HTMLElement = document.createElement('div');

  /**
   * Meant to fill up the space of the DOM node of the app object
   * and for other components of the app object to be positioned relative to it.
   *
   * The purpose of separating the bounding box from the outermost DOM node of the app object
   * is so that styles applied to the outermost DOM node do not affect the bounding box.
   */
  private boundingBox: HTMLDivElement;

  /**
   * The 2D nucleic acid structure drawing of the app object.
   */
  readonly drawing: Drawing;

  #drawingBackgroundColor;

  /**
   * CSS styles that help facilitate user interaction with the drawing.
   */
  readonly #interactionStyles = {
    userSelect: 'none',
    webkitUserSelect: 'none',

    cursor: 'default',
  };

  #missingPrimaryBondsAdder;

  private readonly invertedPrimaryBondsHider: InvertedStraightBondsHider;

  private readonly drawingScrollContainer: CenteringScrollContainer;

  private readonly stackedDrawingsContainer: HTMLDivElement;

  /**
   * The user's view of the drawing.
   */
  readonly drawingView: DrawingView;

  /**
   * A pinch-to-scale feature for the drawing of the app.
   */
  private readonly pinchToScaleFeature: PinchToScaleFeature;

  private dotBracketDrawer: DotBracketDrawer;

  #ctDrawer;

  #schemaDrawer: SchemaDrawer;

  /**
   * The set of SVG elements in the drawing of the app that are currently selected.
   */
  readonly selectedSVGElements: EventfulSet<SVGGraphicsElement> = new EventfulSet();

  /**
   * A drawing overlaid and sized to match the main drawing of the app.
   *
   * Can be used for highlightings of SVG elements (such as the currently selected SVG elements).
   */
  private readonly overlaidDrawing: Drawing;

  /**
   * Watches for when elements are removed from the drawing.
   */
  #elementRemovalObserver;

  /**
   * Highlightings of the currently selected SVG elements in the drawing of the app.
   */
  private readonly selectedSVGElementHighlightings: LiveSVGElementHighlightings;

  readonly #searchHighlightingsContainer = document.createElementNS('http://www.w3.org/2000/svg', 'g');

  private readonly clickSelectTool: ClickSelectTool;

  private readonly selectingRect: SelectingRect;

  #selectAllKeyBindings;

  #deselectKeyBinding = new KeyBinding('Escape', () => this.deselect());

  #removeSelectedKeyBindings = [
    new KeyBinding('Delete', () => this.removeSelected()),
    new KeyBinding('Backspace', () => this.removeSelected()),
  ];

  #arrowKeyBindings = new ArrowKeyBindings(this);
  #altArrowKeyBindings = new AltArrowKeyBindings(this);

  readonly selectedBases: SelectedBases<Nucleobase>;

  private readonly consecutiveBasesSelectingTool: ConsecutiveBasesSelectingTool<Nucleobase>;

  readonly #draggingTool;

  readonly #startPage = new StartPage(this);

  readonly #startPageContainer = document.createElement('div');

  readonly #openForm = new OpenForm();

  #openButton;

  #saveButton;

  #saveKeyBindings = [
    new KeyBinding('KeyS', () => this.save(), { ctrlKey: true }),
    new KeyBinding('KeyS', () => this.save(), { metaKey: true }),
  ];

  #exportButton;

  /**
   * Forms are to go in here.
   */
  private readonly formsContainer: HTMLDivElement;

  #formsFronter: FormsFronter;

  readonly #newForm = new NewForm();

  readonly layoutForm: LayoutForm;

  #editForm;

  readonly exportForm: ExportForm;

  readonly #findForm;

  #aboutForm;

  #aboutButton;

  private readonly toolbar;

  private readonly toolbarContainer = document.createElement('div');

  #toolbarToggle;

  #toolbarToggleKeyBinding;

  #editButton = new EditButton();

  #downloadButton = new DownloadButton(this);

  #newTabKeyBinding = new KeyBinding('Equal', () => this.newTab());

  #duplicateTabKeyBinding = new KeyBinding('Equal', () => this.duplicateTab(), { shiftKey: true });

  #undoStack: FiniteStack<ReturnType<InstanceType<typeof RNAcanvas>['serialized']>> = new FiniteStack(50);

  #redoStack: FiniteStack<ReturnType<InstanceType<typeof RNAcanvas>['serialized']>> = new FiniteStack(50);

  #dropHandler = new DropHandler(this);

  #pasteHandler = new PasteHandler(this);

  readonly #copyHandler = new CopyHandler(this);
  readonly #cutHandler = new CutHandler(this);

  constructor() {
    // make focusable for key bindings to work
    this.domNode.tabIndex = 0;

    this.boundingBox = document.createElement('div');
    this.domNode.appendChild(this.boundingBox);

    // fill up the space of the DOM node of the app object
    this.boundingBox.style.width = '100%';
    this.boundingBox.style.height = '100%';

    this.boundingBox.style.overflow = 'hidden';

    // position all other elements of the app object relative to the bounding box
    this.boundingBox.style.position = 'relative';

    this.drawingScrollContainer = new CenteringScrollContainer();

    this.drawingScrollContainer.style.width = '100%';
    this.drawingScrollContainer.style.height = '100%';
    this.drawingScrollContainer.appendTo(this.boundingBox);

    this.stackedDrawingsContainer = document.createElement('div');
    this.stackedDrawingsContainer.style.position = 'relative';
    this.drawingScrollContainer.append(this.stackedDrawingsContainer);

    this.drawing = new Drawing();

    $(this.drawing.domNode).css({ backgroundColor: 'white' });

    $(this.drawing.domNode).css(this.#interactionStyles);

    // otherwise the default browser drag-and-drop behavior might happen
    this.drawing.domNode.addEventListener('dragstart', event => event.preventDefault(), { capture: true });

    this.#drawingBackgroundColor = new BackgroundColor(this.drawing);

    // give the app a gray and white checkerboard backdrop by default
    this.domNode.style.background = lightBackdrop;

    this.#drawingBackgroundColor.addEventListener('change', async () => {
      this.domNode.style.background = await this.#drawingBackgroundColor.isDark() ? darkBackdrop : lightBackdrop;
    });

    this.#missingPrimaryBondsAdder = new MissingPrimaryBondsAdder(this.drawing);

    this.invertedPrimaryBondsHider = new InvertedStraightBondsHider(
      { [Symbol.iterator]: () => [...this.drawing.primaryBonds].values() },
      this.drawing.domNode,
    );

    this.overlaidDrawing = new Drawing();

    this.overlaidDrawing.domNode.style.position = 'absolute';
    this.overlaidDrawing.domNode.style.top = '0px';
    this.overlaidDrawing.domNode.style.left = '0px';
    this.overlaidDrawing.domNode.style.pointerEvents = 'none';

    this.overlaidDrawing.domNode.style.userSelect = 'none';
    this.overlaidDrawing.domNode.style.webkitUserSelect = 'none';

    // otherwise the default browser drag-and-drop behavior might happen
    this.overlaidDrawing.domNode.addEventListener('dragstart', event => event.preventDefault(), { capture: true });

    // updates the boundaries and scalings of the overlaid drawing to match the main drawing of the app
    let overlaidDrawingResizer = new MutationObserver(() => {
      this.overlaidDrawing.setBoundaries(this.drawing);

      this.overlaidDrawing.horizontalScaling = this.drawing.horizontalScaling;
      this.overlaidDrawing.verticalScaling = this.drawing.verticalScaling;
    });

    overlaidDrawingResizer.observe(this.drawing.domNode, { attributes: true });

    this.stackedDrawingsContainer.append(this.drawing.domNode, this.overlaidDrawing.domNode);

    this.drawingView = new DrawingView(this.drawing, this.horizontalDrawingScrollbar, this.verticalDrawingScrollbar);

    this.pinchToScaleFeature = new PinchToScaleFeature(this.drawing.domNode);
    this.pinchToScaleFeature.horizontalScrollbar = this.horizontalDrawingScrollbar;
    this.pinchToScaleFeature.verticalScrollbar = this.verticalDrawingScrollbar;
    this.pinchToScaleFeature.interactionScope = this.domNode;
    this.pinchToScaleFeature.beforeScaling = () => this.hideOverlaidDrawing();
    this.pinchToScaleFeature.afterScaling = () => this.unhideOverlaidDrawing();

    // watches for when elements are removed from the drawing
    this.#elementRemovalObserver = new MutationObserver(() => {
      let removedElements = [...this.selectedSVGElements].filter(ele => !this.drawing.domNode.contains(ele));
      this.selectedSVGElements.removeAll(removedElements);
    });

    this.#elementRemovalObserver.observe(this.drawing.domNode, { childList: true, subtree: true });

    this.selectedSVGElementHighlightings = new LiveSVGElementHighlightings(this.selectedSVGElements, this.drawing.domNode);
    this.selectedSVGElementHighlightings.appendTo(this.overlaidDrawing.domNode);

    // place above selected SVG element highlightings
    this.overlaidDrawing.domNode.append(this.#searchHighlightingsContainer);

    this.clickSelectTool = new ClickSelectTool(this.drawing.domNode, this.selectedSVGElements);

    this.selectingRect = new SelectingRect(this.drawing.domNode, this.selectedSVGElements);
    this.selectingRect.appendTo(this.overlaidDrawing.domNode);

    this.#drawingBackgroundColor.addEventListener('change', async () => {
      this.overlaidDrawing.domNode.style.filter = await this.#drawingBackgroundColor.isDark() ? 'invert(100%)' : '';
    });

    this.#selectAllKeyBindings = [
      new KeyBinding('KeyA', () => this.selectAll(), { ctrlKey: true }),
      new KeyBinding('KeyA', () => this.selectAll(), { metaKey: true }),
    ];

    this.selectedBases = new SelectedBases(this.drawing, this.selectedSVGElements);

    this.consecutiveBasesSelectingTool = new ConsecutiveBasesSelectingTool(this.drawing, this.selectedBases);

    this.#draggingTool = new DraggingTool(this);

    this.#startPage.domNode.style.position = 'absolute';

    // the Start page should occupy the entire app area when opened
    (['top', 'right', 'bottom', 'left'] as const).forEach(side => this.#startPage.domNode.style[side] = '0px');

    // assign an ID to aid testing
    this.#startPageContainer.id = `start-page-container-${uuidv4()}`;

    // place below forms (since the user should be able to open forms while the Start page is open)
    this.boundingBox.append(this.#startPageContainer);

    this.#openForm.domNode.style.position = 'absolute';
    this.#openForm.domNode.style.top = '68px';
    this.#openForm.domNode.style.left = '86px';

    this.formsContainer = document.createElement('div');
    this.boundingBox.appendChild(this.formsContainer);

    this.#formsFronter = new FormsFronter(this.formsContainer);

    this.#newForm.domNode.style.position = 'absolute';
    this.#newForm.domNode.style.top = '77px';
    this.#newForm.domNode.style.left = '67px';

    this.layoutForm = new LayoutForm(this.drawing, this.selectedBases, {
      beforeMovingBases: () => this.beforeDragging(),
      afterMovingBases: () => this.afterDragging(),
    });

    this.#editForm = new EditForm(this);
    $(this.#editForm.domNode).css({ position: 'absolute', top: '53px', left: '46px' });

    this.exportForm = new ExportForm({ drawing: this.drawing });

    // make unfocusable (for key bindings to work)
    this.exportForm.domNode.removeAttribute('tabindex');

    this.#findForm = new FindForm(this);

    this.#findForm.domNode.style.position = 'absolute';
    this.#findForm.domNode.style.top = '53px';
    this.#findForm.domNode.style.right = '46px';

    this.#aboutForm = new AboutForm();

    this.dotBracketDrawer = new DotBracketDrawer(this.drawing);

    this.#ctDrawer = new CTDrawer(this.drawing);

    this.#schemaDrawer = new SchemaDrawer(this.drawing);

    this.toolbar = new Toolbar(this);

    this.toolbar.appendTo(this.toolbarContainer);
    this.boundingBox.append(this.toolbarContainer);

    // make unfocusable (for key bindings to work)
    this.toolbar.domNode.removeAttribute('tabindex');

    this.#toolbarToggle = new ToolbarToggle({ toolbar: this.toolbar });
    $(this.#toolbarToggle.domNode).css({ position: 'absolute', bottom: '22.5px', left: '15px' });

    this.#toolbarToggleKeyBinding = new KeyBinding('KeyT', () => this.#toolbarToggle.press());
    this.#toolbarToggle.boundKey = 'T';

    let toolbarToggleContainer = document.createElement('div');
    toolbarToggleContainer.append(this.#toolbarToggle.domNode);
    this.boundingBox.append(toolbarToggleContainer);

    this.#openButton = new OpenButton();
    $(this.#openButton.domNode).css({ position: 'absolute', top: '10px', left: '26px' });
    this.boundingBox.append(this.#openButton.domNode);

    this.#openButton.domNode.addEventListener('click', () => {
      this.#openForm.domNode.style.position = 'absolute';

      // open on the left side of the app
      // (may open on the right side of the app when opened from the Start page)
      this.#openForm.domNode.style.left = '86px';
      this.#openForm.domNode.style.right = '';

      this.#openForm.domNode.style.top = '68px';
      this.#openForm.domNode.style.bottom = '';

      this.openForm(this.#openForm);
    });

    this.#saveButton = new SaveButton();
    this.#saveButton.domNode.addEventListener('click', () => this.save());
    $(this.#saveButton.domNode).css({ position: 'absolute', top: '10px', left: '94px' });
    this.boundingBox.append(this.#saveButton.domNode);

    this.#exportButton = new ExportButton();
    this.#exportButton.domNode.addEventListener('click', () => this.openForm(this.exportForm));
    $(this.#exportButton.domNode).css({ position: 'absolute', top: '10px', left: '162px' });
    this.boundingBox.append(this.#exportButton.domNode);

    this.#aboutButton = new AboutButton();
    this.#aboutButton.domNode.addEventListener('click', () => this.openForm(this.#aboutForm));
    $(this.#aboutButton.domNode).css({ position: 'absolute', top: '9px', right: '25px' });
    this.boundingBox.append(this.#aboutButton.domNode);

    this.#drawingBackgroundColor.addEventListener('change', async () => {
      let theme: 'light' | 'dark' = await this.#drawingBackgroundColor.isDark() ? 'dark' : 'light';
      this.#floatingTextButtons.forEach(button => button.theme = theme);
    });

    this.#editButton.domNode.addEventListener('click', () => this.duplicateTab());

    this.#editButton.domNode.style.position = 'absolute';
    this.#editButton.domNode.style.top = '10px';
    this.#editButton.domNode.style.right = '24px';

    this.boundingBox.append(this.#editButton.domNode);

    // hide by default
    this.#editButton.hide();

    this.#downloadButton.domNode.style.position = 'absolute';
    this.#downloadButton.domNode.style.bottom = '18px';
    this.#downloadButton.domNode.style.right = '24px';

    // hide by default
    this.#downloadButton.hide();

    this.boundingBox.append(this.#downloadButton.domNode);

    this.domNode.addEventListener('drop', event => this.#dropHandler.handle(event));
    this.domNode.addEventListener('dragover', event => event.preventDefault());

    this.domNode.addEventListener('paste', event => this.#pasteHandler.handle(event));

    this.domNode.addEventListener('copy', event => this.#copyHandler.handle(event));
    this.domNode.addEventListener('cut', event => this.#cutHandler.handle(event));

    // assign ownership for all key bindings at once
    [...this.keyBindings].forEach(kb => kb.owner = this.domNode);
  }

  /**
   * Appends the DOM node of the app object to the given container node.
   */
  appendTo(container: Node): void {
    container.appendChild(this.domNode);
  }

  /**
   * Removes the DOM node of the app object from its parent container node.
   *
   * (Has no effect if the DOM node of the app object had no parent container node to begin with.)
   */
  remove(): void {
    this.domNode.remove();
  }

  /**
   * The horizontal scrollbar for the drawing of the app.
   */
  get horizontalDrawingScrollbar() {
    return this.drawingScrollContainer.horizontalScrollbar;
  }

  /**
   * The vertical scrollbar for the drawing of the app.
   */
  get verticalDrawingScrollbar() {
    return this.drawingScrollContainer.verticalScrollbar;
  }

  /**
   * The scrollbars for the drawing of the app.
   */
  get drawingScrollbars() {
    return this.drawingScrollContainer.scrollbars;
  }

  /**
   * The user's view of the drawing.
   */
  get view() {
    return this.drawingView;
  }

  addSearchHighlighting(eles: Iterable<DrawingElement | SVGGraphicsElement>): SearchHighlighting {
    let svgGraphicsElements = [...eles].map(ele => ele instanceof SVGGraphicsElement ? ele : ele.domNode);

    let elesCollection = {
      [Symbol.iterator]() {
        return svgGraphicsElements.values();
      },

      addEventListener(name: 'change', listener: () => void): void {
        // nothing to do (for a static collection)
      },
    };

    let searchHighlighting = new SearchHighlighting(elesCollection, this.drawing.domNode);

    this.#searchHighlightingsContainer.append(searchHighlighting.domNode);

    return searchHighlighting;
  }

  /**
   * Hides the overlaid drawing by setting its `visibility` CSS property to `hidden`.
   *
   * Can be used to hide element highlightings (e.g., when dragging elements).
   */
  private hideOverlaidDrawing(): void {
    this.overlaidDrawing.domNode.style.visibility = 'hidden';
  }

  /**
   * Undoes the action(s) of the `hideOverlaidDrawing` method.
   */
  private unhideOverlaidDrawing(): void {
    this.overlaidDrawing.domNode.style.visibility = 'visible';
  }

  get peripheralUI() {
    let fullElements = [
      this.#openButton,
      this.#saveButton,
      this.#exportButton,
      this.#aboutButton,
      this.#toolbarToggle,
      this.toolbar,
    ];

    let minimalElements = [
      this.#editButton,
      this.#downloadButton,
    ];

    let allElements = new Set([...fullElements, ...minimalElements]);

    let hide = () => allElements.forEach(ele => ele.hide());

    let showFull = () => {
      hide();
      fullElements.forEach(ele => ele.show());
    };

    let showMinimal = () => {
      hide();
      minimalElements.forEach(ele => ele.show());
    }

    // an alias for `showFull()`
    let show = showFull;

    return { hide, showFull, showMinimal, show };
  }

  /**
   * Draws whatever is specified by the text
   * (e.g., a structure in dot-bracket notation,
   * a structure in CT format,
   * a saved RNAcanvas app state).
   *
   * May throw for invalid text inputs.
   */
  draw(text: string) {
    if (isJSON(text)) {
      let previousState = JSON.parse(text);

      // just draw the drawing (e.g., don't reselect previously selected elements or restore the drawing view)
      this.restore({ drawing: previousState.drawing });

      return undefined;
    }

    if (isCT(text)) {
      return this.drawCT(text);
    }

    let parsed = isFASTA(text) ? parseFASTA(text) : parseStructure(text);

    return this.drawDotBracket(parsed.sequence, parsed.dotBracket);
  }

  /**
   * Draws the specified structure (expressed in dot-bracket notation) on the drawing of the app.
   *
   * A nucleobase will be added to the drawing for each character in the sequence of the structure.
   *
   * A secondary bond will be added to the drawing for each base-pair expressed in the dot-bracket notation
   * for the structure.
   *
   * Currently, this method is only able to handle simple dot-bracket notation
   * (i.e., that only contains the characters ".", "(" and ")").
   *
   * A primary bond will also be added between each consecutive pair of bases in the sequence of bases.
   *
   * This method will also radialize the layout of the drawn bases.
   *
   * @param seq The sequence of the structure to draw.
   * @param dotBracket Dot-bracket notation expressing the base-pairs in the structure to draw.
   */
  drawDotBracket(seq: string, dotBracket: string) {
    return this.dotBracketDrawer.draw(seq, dotBracket);
  }

  /**
   * Draws the structure specified by the provided CT string in the drawing of the app.
   *
   * A CT string could be the text contents of a CT file, for example.
   *
   * Throws if unable to parse the CT string.
   */
  drawCT(ctString: string) {
    return this.#ctDrawer.draw(ctString);
  }

  /**
   * Draws the provided schema (on top of whatever is currently already drawn).
   *
   * See the R2DT RNA 2D JSON schema format for more information on schemas.
   *
   * This method might throw for invalid schemas,
   * in which case the drawing of the app might get left in a partially drawn state
   * (e.g., with only part of the schema having been drawn).
   */
  drawSchema(schema: Parameters<SchemaDrawer['draw']>[0]): void | never {
    this.#schemaDrawer.draw(schema);
  }

  get selection() {
    return {
      isEmpty: () => this.selectedSVGElements.size == 0,
    };
  }

  /**
   * The currently selected SVG element.
   *
   * This getter will throw if no SVG elements or more than one SVG element
   * are currently selected.
   */
  get selectedSVGElement(): SVGGraphicsElement | never {
    let selectedSVGElements = [...this.selectedSVGElements];

    if (selectedSVGElements.length == 1) {
      return selectedSVGElements[0];
    } else if (selectedSVGElements.length > 1) {
      throw new Error('More than one SVG element is selected.');
    } else {
      throw new Error('No SVG elements are selected.');
    }
  }

  /**
   * Deselects any currently selected elements and then adds the specified elements to those selected.
   */
  select(eles: Iterable<SVGGraphicsElement | { readonly domNode: SVGGraphicsElement}>): void {
    this.deselect();

    this.addToSelected(eles);
  }

  /**
   * Adds the specified elements to the set of selected elements
   * (without deselecting any elements).
   */
  addToSelected(eles: Iterable<SVGGraphicsElement | { readonly domNode: SVGGraphicsElement }>): void {
    let svgGraphicsElements: SVGGraphicsElement[] = [];

    let drawingElements: { readonly domNode: SVGGraphicsElement }[] = [];

    [...eles].forEach(ele => {
      if (ele instanceof SVGGraphicsElement) {
        svgGraphicsElements.push(ele);
      } else {
        drawingElements.push(ele);
      }
    });

    this.selectedSVGElements.addAll(svgGraphicsElements);

    this.selectedSVGElements.addAll(drawingElements.map(ele => ele.domNode));
  }

  /**
   * Removes the specified elements from that which are currently selected.
   */
  removeFromSelected(eles: Iterable<SVGGraphicsElement | { readonly domNode: SVGGraphicsElement }>): void {
    let svgGraphicsElements: SVGGraphicsElement[] = [];

    let drawingElements: { readonly domNode: SVGGraphicsElement }[] = [];

    [...eles].forEach(ele => {
      if (ele instanceof SVGGraphicsElement) {
        svgGraphicsElements.push(ele);
      } else {
        drawingElements.push(ele);
      }
    });

    this.selectedSVGElements.removeAll(svgGraphicsElements);

    this.selectedSVGElements.removeAll(drawingElements.map(ele => ele.domNode));
  }

  /**
   * Selects all SVG (graphics) elements in the drawing of the app.
   */
  selectAll(): void {
    this.selectedSVGElements.addAll([...this.drawing.domNode.children].filter(isSVGGraphicsElement));
  }

  /**
   * Deselect all currently selected elements.
   */
  deselect(): void {
    this.selectedSVGElements.clear();
  }

  /**
   * Removes all selected elements from the drawing of the app.
   *
   * This method will push the undo stack prior to removing any elements.
   */
  removeSelected(): void {
    let eles = [...this.selectedSVGElements];

    // nothing to remove
    if (eles.length == 0) { return; }

    this.pushUndoStack();

    // don't forget to deselect them
    this.selectedSVGElements.clear();

    eles.forEach(ele => ele.remove());
  }

  /**
   * The currently selected base.
   *
   * This getter will throw if no bases or more than one base are currently selected.
   */
  get selectedBase(): Nucleobase | never {
    let selectedBases = [...this.selectedBases];

    if (selectedBases.length == 1) {
      return selectedBases[0];
    } else if (selectedBases.length > 1) {
      throw new Error('More than one base is selected.');
    } else {
      throw new Error('No bases are selected.');
    }
  }

  get selectedNumberings() {
    let getSelectedNumberings = () => {
      let selectedSVGElements = new Set(this.selectedSVGElements);

      return [...this.drawing.numberings].filter(n => selectedSVGElements.has(n.domNode));
    };

    return {
      [Symbol.iterator]() { return getSelectedNumberings().values(); },

      toArray: () => getSelectedNumberings(),

      addEventListener: (name: 'change', listener: () => void) => {
        this.selectedSVGElements.addEventListener(name, listener);
      },
    };
  }

  get selectedNumberingLines() {
    let getSelectedNumberingLines = () => {
      let selectedSVGElements = new Set(this.selectedSVGElements);

      return [...this.drawing.numberingLines].filter(line => selectedSVGElements.has(line.domNode));
    };

    return {
      [Symbol.iterator]() {
        return getSelectedNumberingLines().values();
      },

      toArray: () => getSelectedNumberingLines(),

      addEventListener: (name: 'change', listener: () => void) => {
        this.selectedSVGElements.addEventListener(name, listener);
      },
    };
  }

  /**
   * Represents the currently selected outlines.
   */
  get selectedOutlines() {
    let getSelectedOutlines = () => {
      let selectedSVGElements = new Set(this.selectedSVGElements);
      return [...this.drawing.outlines].filter(o => selectedSVGElements.has(o.domNode));
    }

    return {
      [Symbol.iterator]() {
        return getSelectedOutlines().values();
      },

      toArray: () => getSelectedOutlines(),

      /**
       * Listeners are called whenever the set of currently selected outlines changes.
       *
       * Listeners might sometimes get called even when the set of currently selected outlines
       * doesn't actually change.
       */
      addEventListener: (name: 'change', listener: () => void) => {
        this.selectedSVGElements.addEventListener(name, listener);
      },
    }
  }

  get selectedPrimaryBonds() {
    let getSelectedPrimaryBonds = () => {
      let selectedSVGElements = new Set(this.selectedSVGElements);

      return [...this.drawing.primaryBonds].filter(pb => selectedSVGElements.has(pb.domNode));
    }

    return {
      [Symbol.iterator]() {
        return getSelectedPrimaryBonds().values();
      },

      toArray: () => getSelectedPrimaryBonds(),

      /**
       * Listeners are called whenever the current selection of primary bonds changes.
       */
      addEventListener: (name: 'change', listener: () => void) => {
        this.selectedSVGElements.addEventListener(name, listener);
      },
    }
  }

  get selectedSecondaryBonds() {
    let getSelectedSecondaryBonds = () => {
      let selectedSVGElements = new Set(this.selectedSVGElements);

      return [...this.drawing.secondaryBonds].filter(sb => selectedSVGElements.has(sb.domNode));
    }

    return {
      [Symbol.iterator]() {
        return getSelectedSecondaryBonds().values();
      },

      toArray: () => getSelectedSecondaryBonds(),

      /**
       * Listeners are called whenever the current selection of secondary bonds changes.
       */
      addEventListener: (name: 'change', listener: () => void) => {
        this.selectedSVGElements.addEventListener(name, listener);
      },
    }
  }

  get selectedTertiaryBonds() {
    let getSelectedTertiaryBonds = () => {
      let selectedSVGElements = this.selectedSVGElements;

      return [...this.drawing.tertiaryBonds].filter(tb => selectedSVGElements.include(tb.domNode));
    };

    let addEventListener = (name: 'change', listener: () => void) => this.selectedSVGElements.addEventListener(name, listener);

    let removeEventListener = (name: 'change', listener: () => void) => this.selectedSVGElements.removeEventListener(name, listener);

    return {
      [Symbol.iterator]() {
        return getSelectedTertiaryBonds().values();
      },

      toArray: () => getSelectedTertiaryBonds(),

      addEventListener,
      removeEventListener,
    };
  }

  get selectedStrungElements() {
    let toArray = () => this.drawing.strungElements.toArray().filter(ele => this.selectedSVGElements.include(ele.domNode));

    let addEventListener = (name: 'change', listener: () => void) => this.selectedSVGElements.addEventListener(name, listener);

    let removeEventListener = (name: 'change', listener: () => void) => this.selectedSVGElements.removeEventListener(name, listener);

    return {
      [Symbol.iterator]() { return toArray().values(); },

      toArray,

      addEventListener,
      removeEventListener,
    };
  }

  get selectedElementHighlightings() {
    return {
      domNode: this.selectedSVGElementHighlightings.domNode,
    };
  }

  /**
   * The Start page interface.
   */
  get startPage() {
    return {
      open: () => this.#startPageContainer.append(this.#startPage.domNode),
      close: () => this.#startPage.domNode.remove(),

      isOpen: () => this.#startPageContainer.contains(this.#startPage.domNode),
    };
  }

  get forms() {
    return {
      'new': this.#newForm,
      'open': this.#openForm,
      'layout': this.layoutForm,
      'edit': this.#editForm,
      'find': this.#findForm,
      'export': this.exportForm,
      'about': this.#aboutForm,
    };
  }

  openForm(form: Form | Node | string): void | never {
    if (form instanceof Node) {
      this.formsContainer.appendChild(form);
      return;
    }

    if (isString(form)) {
      let formName = form.toLowerCase();

      if (isFormName(formName)) {
        form = this.forms[formName];
      } else {
        throw new Error(`Unrecognized form name: "${form}".`);
      }
    }

    form.reposition ? form.reposition() : {};

    form.refresh ? form.refresh() : {};

    this.formsContainer.append(form.domNode);
  }

  /**
   * Closes the topmost form.
   *
   * Does nothing if no forms are open.
   */
  closeForm(): void {
    this.formsContainer.lastChild?.remove();
  }

  /**
   * Closes all forms.
   *
   * Does nothing if no forms are open.
   */
  closeAllForms(): void {
    let allForms = [...this.formsContainer.childNodes];

    // closing the forms top-to-bottom should have better performance in principle
    allForms.reverse();

    allForms.forEach(form => form.remove());
  }

  /**
   * The CSS style declaration for the actual DOM node of the app object.
   */
  get style() {
    return this.domNode.style;
  }

  /**
   * Returns the serialized form of an app instance,
   * which is a JSON-serializable object containing the app's savable state.
   *
   * Throws if unable to properly serialize the app instance.
   */
  serialized() {
    let selectedSVGElements = [...this.selectedSVGElements];

    // elements need to have an ID to be "found" again
    // (SVG element IDs must also begin with a letter)
    selectedSVGElements.forEach(ele => ele.id = ele.id ? ele.id : 'id-' + uuidv4());

    return {
      drawing: this.drawing.serialized(),

      selectedSVGElementIDs: selectedSVGElements.map(ele => ele.id),

      drawingView: this.drawingView.serialized(),
    };
  }

  /**
   * Offers for download an RNAcanvas file of the current state of the app.
   */
  save(): void {
    let name = `${this.#saveName}.rnacanvas`;

    let content = JSON.stringify(this.serialized());

    let type = 'text/plain';

    (new DownloadableFile(name, content, { type })).download();
  }

  /**
   * The name to save files with (e.g., saved .rnacanvas files, exported SVG files).
   */
  get #saveName(): string {
    let saveName = this.drawing.name?.trim();

    return saveName ? saveName : 'Drawing';
  }

  /**
   * Restores a previous state of the app.
   *
   * Throws if unable to do so.
   *
   * This method is atomic in that
   * if it is unable to restore a previous app state
   * then the current state of the app will be left unchanged.
   *
   * @param previousState The serialized form of an app instance.
   */
  restore(previousState: unknown): void | never {
    if (!isNonNullObject(previousState)) { throw new Error('Previous app state must be an object.'); }

    if (!previousState.drawing) { throw new Error('Previous app state is missing a drawing.'); }

    // can throw (in an atomic way)
    this.drawing.restore(previousState.drawing);

    // legacy drawings always had white background colors (though not explicitly set in-line)
    if (isLegacy(previousState)) {
      this.drawing.domNode.style.backgroundColor = 'white';
    }

    // necessary when restoring legacy app states (can also do all the time to be safe)
    $(this.drawing.domNode).css(this.#interactionStyles);

    // the `querySelector()` method can throw for invalid selectors
    try {
      let selectedSVGElementIDs: string[] = isStringsArray(previousState.selectedSVGElementIDs) ? previousState.selectedSVGElementIDs : [];

      let selectedSVGElements = selectedSVGElementIDs.map(id => this.drawing.domNode.querySelector('#' + id));

      this.selectedSVGElements.clear();

      // only restore if all previously selected SVG elements were successfully retrieved
      isSVGGraphicsElementsArray(selectedSVGElements) ? this.selectedSVGElements.addAll(selectedSVGElements) : {};
    } catch (error) {
      console.warn(error);
      console.warn('Unable to reselect the previously selected elements.');
    }

    if (previousState.drawingView) {
      try {
        this.drawingView.restore(previousState.drawingView);
      } catch (error) {
        console.warn(error);
        console.warn("Unable to restore the user's view of the drawing.");
      }
    }
  }

  /**
   * Pushes the current state of the app onto the top of the undo stack
   * and clears the redo stack.
   *
   * Throws if unable to do so
   * (e.g., the app instance is unable to be properly serialized).
   */
  pushUndoStack(): void | never {
    // want to clear the redo stack even if app serialization fails
    this.#redoStack.empty();

    this.#undoStack.push(this.serialized());
  }

  canUndo(): boolean {
    return this.#undoStack.size > 0;
  }

  /**
   * Throws if the undo stack is empty,
   * if the current state of the app cannot be properly serialized
   * (so that it can be pushed onto the redo stack),
   * or if the app state at the top of the undo stack cannot be restored.
   *
   * This method is atomic in that when it throws
   * the current state of the app will be left unchanged.
   */
  undo(): void | never {
    let currentState = this.serialized();

    this.restore(this.#undoStack.pop());

    this.#redoStack.push(currentState);
  }

  /**
   * The undo stack interface.
   */
  get undoStack() {
    let peek: () => PreviousState | never = () => this.#undoStack.peek();

    return {
      isEmpty: () => this.#undoStack.isEmpty(),
      addEventListener: (name: 'change', listener: () => void) => this.#undoStack.addEventListener(name, listener),
      removeEventListener: (name: 'change', listener: () => void) => this.#undoStack.removeEventListener(name, listener),

      /**
       * Throws if the undo stack is empty.
       *
       * The returned previous state should not be modified by outside code.
       */
      peek,

      /**
       * Push the undo stack with the current app state.
       */
      push: () => this.pushUndoStack(),
    };
  }

  canRedo(): boolean {
    return this.#redoStack.size > 0;
  }

  /**
   * Throws if the redo stack is empty,
   * if the current state of the app cannot be properly serialized
   * (so that it can be pushed onto the undo stack),
   * or if the app state at the top of the redo stack cannot be restored.
   *
   * This method is atomic in that when it throws
   * the current state of the app will be left unchanged.
   */
  redo(): void | never {
    let currentState = this.serialized();

    this.restore(this.#redoStack.pop());

    this.#undoStack.push(currentState);
  }

  /**
   * The redo stack interface.
   */
  get redoStack() {
    let peek: () => PreviousState | never = () => this.#redoStack.peek();

    return {
      isEmpty: () => this.#redoStack.isEmpty(),
      addEventListener: (name: 'change', listener: () => void) => this.#redoStack.addEventListener(name, listener),
      removeEventListener: (name: 'change', listener: () => void) => this.#redoStack.removeEventListener(name, listener),

      /**
       * Throws if the redo stack is empty.
       *
       * The returned previous state should not be modified by outside code.
       */
      peek,
    };
  }

  beforeEdit() {
    // don't let this disrupt editing (even if it throws)
    try {
      this.pushUndoStack();
    } catch (error: unknown) {
      console.warn(error);
    }
  }

  afterEdit() {}

  beforeDragging() {
    this.beforeEdit();

    this.hideOverlaidDrawing();
  }

  afterDragging() {
    this.unhideOverlaidDrawing();
  }

  /**
   * Downloads the drawing in its current state as an SVG image.
   */
  exportSVG() {
    let name = `${this.#saveName}.svg`;

    let content = this.drawing.outerXML;

    let type = 'text/plain';

    (new DownloadableFile(name, content, { type })).download();
  }

  /**
   * Downloads the drawing for the user as a PNG image.
   */
  async exportPNG() {
    let canvas = await drawOnCanvas(this.drawing.domNode);

    let name = `${this.#saveName}.png`;

    canvas.toBlob(
      blob => {
        if (blob) { (new DownloadableFile(name, blob)).download(); }
        else { throw new Error('Unable to convert canvas to blob.'); }
      },
      'image/png',
      1,
    );
  }

  /**
   * Downloads the drawing for the user as a JPEG image.
   */
  async exportJPEG() {
    let canvas = await drawOnCanvas(this.drawing.domNode);

    let name = `${this.#saveName}.jpeg`;

    canvas.toBlob(
      blob => {
        if (blob) { (new DownloadableFile(name, blob)).download(); }
        else { throw new Error('Unable to convert canvas to blob.'); }
      },
      'image/jpeg',
      1,
    );
  }

  get #floatingTextButtons() {
    return [
      this.#openButton,
      this.#saveButton,
      this.#exportButton,
      this.#aboutButton,
      this.#editButton,
    ];
  }

  get keyBindings(): Iterable<{ owner: Element | undefined }> {
    return [
      ...this.layoutForm.keyBindings,
      ...this.exportForm.keyBindings,
      ...this.toolbar.keyBindings,
      ...this.#selectAllKeyBindings,
      this.#deselectKeyBinding,
      ...this.#removeSelectedKeyBindings,
      ...this.#arrowKeyBindings,
      ...this.#altArrowKeyBindings,
      ...this.#saveKeyBindings,
      this.#newTabKeyBinding,
      this.#duplicateTabKeyBinding,
      this.#toolbarToggleKeyBinding,
    ];
  }

  /**
   * Opens a new tab of the RNAcanvas app.
   */
  newTab(): void {
    // hard-code the RNAcanvas URL (in case the RNAcanvas app object is currently embedded in another website)
    window.open('https://code.rnacanvas.app', '_blank');
  }

  /**
   * Opens a duplicate tab of the RNAcanvas app.
   *
   * Does so by opening a new tab of the RNAcanvas app with the same URL parameters
   * - except the `peripheral_ui` URL parameter will be omitted from the new tab
   * so that the new tab is always opened with a full peripheral UI.
   *
   * (This is a useful property of this method when the RNAcanvas app currently exists within an `iframe` element
   * embedded in another website without the full peripheral UI being shown.)
   *
   * Known issue #1: This method will simply open a new blank tab of the RNAcanvas app
   * if the RNAcanvas URL interface was not used when creating the current tab.
   *
   * Known issue #2: This method cannot currently recreate edits that the user has made to the drawing
   * in the new duplicate tab.
   */
  duplicateTab(): void {
    let url = new URL(window.location.href);

    url.searchParams.delete('peripheral_ui');

    // hard-code URL origin
    // (in case the RNAcanvas app is currently embedded in another website)
    window.open(
      'https://code.rnacanvas.app' + '?' + url.searchParams.toString(),
      '_blank',
    );
  }
}

type PreviousState = NonNullObject;

type Numbering = ReturnType<InstanceType<typeof RNAcanvas>['drawing']['number']>[0];

type NonNullObject = { [name: string]: unknown };

/**
 * A white and gray checkerboard pattern.
 */
const lightBackdrop = 'repeating-conic-gradient(#eee 0% 25%, white 0% 50%) 50% / 20px 20px';

/**
 * A black and dark gray checkerboard pattern.
 */
const darkBackdrop = 'repeating-conic-gradient(#1d1d1f 0% 25%, black 0% 50%) 50% / 20px 20px';

type FormName = keyof InstanceType<typeof RNAcanvas>['forms'];

function isFormName(value: unknown): value is FormName {
  let app = new RNAcanvas();

  return (
    isString(value)
    && value in app.forms
  );
}
