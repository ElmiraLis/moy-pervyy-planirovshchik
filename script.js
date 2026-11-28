(() => {
  "use strict";

  const SCHEMA_VERSION = 1;
  const STORAGE_KEY = "myWeekPlanner.state.v1";
  const TIME_ZONE = "Europe/Moscow";
  const DESCRIPTION_LIMIT = 3000;
  const TITLE_LIMIT = 100;
  const GENERATED_TITLE_LIMIT = 60;
  const AUTOSAVE_DELAY = 300;
  const NOTE_AUTOSAVE_DELAY = 500;
  const ORDER_STEP = 1000;
  const WEEK_DRAG_HOVER_DELAY = 700;

  const TASK_TYPES = new Set(["work", "personal"]);
  const PRIORITIES = new Set(["high", "medium", "none"]);
  const FREQUENCIES = new Set(["daily", "weekly"]);
  const END_MODES = new Set(["never", "onDate"]);
  const EXCEPTION_STATES = new Set(["active", "completed", "cancelled"]);
  const NOTE_TITLE_MODES = new Set(["auto", "manual"]);
  const FIRST_RUN_HINT_IDS = Object.freeze(["create-task", "drag-task", "undated-tasks", "notes"]);

  const VIEW_TITLES = {
    planner: "Моя неделя",
    "all-tasks": "Все задачи — Моя неделя",
    notes: "Заметки — Моя неделя",
    archive: "Архив — Моя неделя",
    settings: "Настройки — Моя неделя",
  };

  const VIEW_NAMES = {
    planner: "Планировщик",
    "all-tasks": "Все задачи",
    notes: "Заметки",
    archive: "Архив",
    settings: "Настройки",
  };

  const views = new Map(
    [...document.querySelectorAll("[data-view]")].map((view) => [view.dataset.view, view]),
  );
  const viewButtons = [...document.querySelectorAll("[data-view-target]")];
  const statusRegion = document.querySelector("#view-status");
  const storageError = document.querySelector("#storage-error");
  const dataLoadBlocker = document.querySelector("#data-load-blocker");
  const dataLoadTitle = document.querySelector("#data-load-title");
  const dataLoadMessage = document.querySelector("#data-load-message");
  const resetCorruptDataButton = document.querySelector("#reset-corrupt-data");
  const appShell = document.querySelector(".app-shell");
  const plannerLayout = document.querySelector("#planner-layout");
  const plannerTitle = document.querySelector("#planner-title");
  const firstRunHints = document.querySelector("#first-run-hints");
  const selectedDayCaption = document.querySelector("#selected-day-caption");
  const weekStatus = document.querySelector("#week-status");
  const weekLabelButton = document.querySelector('[data-week-action="current"]');
  const weekActionButtons = [...document.querySelectorAll("[data-week-action]")];
  const undatedToggle = document.querySelector("#undated-toggle");
  const undatedCount = document.querySelector("#undated-count");
  const undatedTaskList = document.querySelector("#undated-task-list");
  const undatedEmpty = document.querySelector("#undated-empty");
  const undatedPanelContent = document.querySelector("#undated-panel-content");
  const dayCardKicker = document.querySelector("#day-card-kicker");
  const dayCardTitle = document.querySelector("#day-card-title");
  const dayTimelineScroll = document.querySelector("#day-timeline-scroll");
  const selectedDayEmpty = document.querySelector("#selected-day-empty");
  const untimedTaskList = document.querySelector("#untimed-task-list");
  const untimedEmpty = document.querySelector("#untimed-empty");
  const untimedZone = untimedTaskList?.closest(".untimed-zone");
  const hourGrid = document.querySelector("#hour-grid");
  const weekOverviewRange = document.querySelector("#week-overview-range");
  const weekDays = document.querySelector("#week-days");
  const weekEmpty = document.querySelector("#week-empty");
  const allTasksWeekRange = document.querySelector("#all-tasks-week-range");
  const allTasksWeekStrip = document.querySelector("#all-tasks-week-strip");
  const allTasksWeekPreviousButton = document.querySelector("#all-tasks-week-previous");
  const allTasksWeekCurrentButton = document.querySelector("#all-tasks-week-current");
  const allTasksWeekNextButton = document.querySelector("#all-tasks-week-next");
  const allTasksGroups = document.querySelector("#all-tasks-groups");
  const allTasksEmpty = document.querySelector("#all-tasks-empty");
  const allTasksDeleteOverlay = document.querySelector("#all-tasks-delete-overlay");
  const allTasksDeleteMessage = document.querySelector("#all-tasks-delete-message");
  const allTasksDeleteCancelButton = document.querySelector("#all-tasks-delete-cancel");
  const allTasksDeleteConfirmButton = document.querySelector("#all-tasks-delete-confirm");
  const createTaskButton = document.querySelector("#create-task-button");
  const addUndatedTaskButton = document.querySelector("#add-undated-task");
  const addUntimedTaskButton = document.querySelector("#add-untimed-task");
  const taskCreateOverlay = document.querySelector("#task-create-overlay");
  const taskCreateDialog = document.querySelector("#task-create-dialog");
  const taskCreateForm = document.querySelector("#task-create-form");
  const taskCreateCloseButton = document.querySelector("#task-create-close");
  const taskCreateCancelButton = document.querySelector("#task-create-cancel");
  const taskDescriptionInput = document.querySelector("#task-description");
  const taskDescriptionCount = document.querySelector("#task-description-count");
  const taskDescriptionError = document.querySelector("#task-description-error");
  const taskDateInput = document.querySelector("#task-date");
  const taskDateError = document.querySelector("#task-date-error");
  const taskHourInput = document.querySelector("#task-hour");
  const taskPriorityInput = document.querySelector("#task-priority");
  const taskRecurrenceInput = document.querySelector("#task-recurrence");
  const taskRecurrenceEndModeInput = document.querySelector("#task-recurrence-end-mode");
  const taskRecurrenceEndModeField = document.querySelector(".recurrence-end-mode");
  const taskRecurrenceEndDateInput = document.querySelector("#task-recurrence-end-date");
  const taskRecurrenceEndDateField = document.querySelector(".recurrence-end-date");
  const taskRecurrenceEndDateError = document.querySelector("#task-recurrence-end-date-error");
  const taskWeekdaysFieldset = document.querySelector("#task-weekdays-fieldset");
  const taskWeekdaysHelp = document.querySelector("#task-weekdays-help");
  const taskWeekdaysError = document.querySelector("#task-weekdays-error");
  const taskSubmitError = document.querySelector("#task-submit-error");
  const appToast = document.querySelector("#app-toast");
  const taskEditOverlay = document.querySelector("#task-edit-overlay");
  const taskEditDialog = document.querySelector("#task-edit-dialog");
  const taskEditForm = document.querySelector("#task-edit-form");
  const taskEditCloseButton = document.querySelector("#task-edit-close");
  const taskEditDoneButton = document.querySelector("#task-edit-done");
  const taskEditNameInput = document.querySelector("#task-edit-name");
  const taskEditNameCount = document.querySelector("#task-edit-name-count");
  const taskEditNameError = document.querySelector("#task-edit-name-error");
  const taskEditDescriptionInput = document.querySelector("#task-edit-description");
  const taskEditDescriptionCount = document.querySelector("#task-edit-description-count");
  const taskEditDescriptionError = document.querySelector("#task-edit-description-error");
  const taskEditDateInput = document.querySelector("#task-edit-date");
  const taskEditDateError = document.querySelector("#task-edit-date-error");
  const taskEditHourInput = document.querySelector("#task-edit-hour");
  const taskEditPriorityInput = document.querySelector("#task-edit-priority");
  const taskEditSubmitError = document.querySelector("#task-edit-submit-error");
  const taskEditSaveStatus = document.querySelector("#task-edit-save-status");
  const taskWeekEarlierButton = document.querySelector("#task-week-earlier");
  const taskWeekLaterButton = document.querySelector("#task-week-later");
  const taskDeleteButton = document.querySelector("#task-delete-button");
  const taskDeleteOverlay = document.querySelector("#task-delete-overlay");
  const taskDeleteMessage = document.querySelector("#task-delete-message");
  const taskDeleteCancelButton = document.querySelector("#task-delete-cancel");
  const taskDeleteConfirmButton = document.querySelector("#task-delete-confirm");
  const taskEditRecurrenceInput = document.querySelector("#task-edit-recurrence");
  const taskEditRecurrenceEndModeInput = document.querySelector("#task-edit-recurrence-end-mode");
  const taskEditRecurrenceEndModeField = document.querySelector("#task-edit-recurrence-end-mode-field");
  const taskEditRecurrenceEndDateInput = document.querySelector("#task-edit-recurrence-end-date");
  const taskEditRecurrenceEndDateField = document.querySelector("#task-edit-recurrence-end-date-field");
  const taskEditRecurrenceEndDateError = document.querySelector("#task-edit-recurrence-end-date-error");
  const taskEditWeekdaysFieldset = document.querySelector("#task-edit-weekdays-fieldset");
  const taskEditWeekdaysError = document.querySelector("#task-edit-weekdays-error");
  const taskEditQuickWeekActions = document.querySelector(".quick-week-actions");
  const taskEditHeading = document.querySelector("#task-edit-title");
  const recurrenceScopeOverlay = document.querySelector("#recurrence-scope-overlay");
  const recurrenceScopeTitle = document.querySelector("#recurrence-scope-title");
  const recurrenceScopeMessage = document.querySelector("#recurrence-scope-message");
  const recurrenceScopeWarning = document.querySelector("#recurrence-scope-warning");
  const recurrenceScopeCancel = document.querySelector("#recurrence-scope-cancel");
  const recurrenceScopeButtons = [...document.querySelectorAll("[data-recurrence-scope]")];
  const archiveList = document.querySelector("#archive-list");
  const archiveEmptyState = document.querySelector("#archive-empty-state");
  const archiveDeleteOverlay = document.querySelector("#archive-delete-overlay");
  const archiveDeleteMessage = document.querySelector("#archive-delete-message");
  const archiveDeleteCancelButton = document.querySelector("#archive-delete-cancel");
  const archiveDeleteConfirmButton = document.querySelector("#archive-delete-confirm");
  const archiveRestoreOverlay = document.querySelector("#archive-restore-overlay");
  const archiveRestoreDialog = document.querySelector("#archive-restore-dialog");
  const archiveRestoreForm = document.querySelector("#archive-restore-form");
  const archiveRestoreTaskName = document.querySelector("#archive-restore-task-name");
  const archiveRestoreCloseButton = document.querySelector("#archive-restore-close");
  const archiveRestoreCancelButton = document.querySelector("#archive-restore-cancel");
  const archiveRestoreDestinationFieldset = document.querySelector("#archive-restore-destination-fieldset");
  const archiveRestoreDestinationError = document.querySelector("#archive-restore-destination-error");
  const archiveRestoreDateInput = document.querySelector("#archive-restore-date");
  const archiveRestoreDateError = document.querySelector("#archive-restore-date-error");
  const archiveRestoreHourInput = document.querySelector("#archive-restore-hour");
  const archiveRestoreSubmitError = document.querySelector("#archive-restore-submit-error");
  const createNoteButton = document.querySelector("#create-note-button");
  const notesList = document.querySelector("#notes-list");
  const notesEmptyState = document.querySelector("#notes-empty-state");
  const noteDeleteOverlay = document.querySelector("#note-delete-overlay");
  const noteDeleteMessage = document.querySelector("#note-delete-message");
  const noteDeleteCancelButton = document.querySelector("#note-delete-cancel");
  const noteDeleteConfirmButton = document.querySelector("#note-delete-confirm");
  const timezoneOffset = document.querySelector("#timezone-offset");
  const deleteAllDataButton = document.querySelector("#delete-all-data-button");
  const deleteAllDataOverlay = document.querySelector("#delete-all-data-overlay");
  const deleteAllDataDialog = document.querySelector("#delete-all-data-dialog");
  const deleteAllDataForm = document.querySelector("#delete-all-data-form");
  const deleteAllDataCloseButton = document.querySelector("#delete-all-data-close");
  const deleteAllDataCancelButton = document.querySelector("#delete-all-data-cancel");
  const deleteAllDataConfirmation = document.querySelector("#delete-all-data-confirmation");
  const deleteAllDataConfirmButton = document.querySelector("#delete-all-data-confirm");
  const deleteAllDataError = document.querySelector("#delete-all-data-error");

  let activeView = "planner";
  let appState = createEmptyState();
  let isDataBlocked = false;
  let initialLoadStatus = "empty";
  let fallbackIdCounter = 0;
  let taskDialogTrigger = null;
  let toastTimer = null;
  let editingTaskId = null;
  let editingRecurringRef = null;
  let recurrenceScopeAction = null;
  let editDialogTrigger = null;
  let editSaveTimer = null;
  let editIsDirty = false;
  let editSaveAttemptCount = 0;
  let draggedTaskId = null;
  let draggedCard = null;
  let activeDropTarget = null;
  let activeInsertionCard = null;
  let weekHoverTimer = null;
  let weekHoverButton = null;
  let pointerDragCandidate = null;
  let suppressDragClickUntil = 0;
  let pendingArchiveDeleteId = null;
  let archiveDeleteTrigger = null;
  let pendingArchiveRestoreId = null;
  let archiveRestoreTrigger = null;
  let pendingAllTasksDeleteId = null;
  let allTasksDeleteTrigger = null;
  let recurrenceScopeStandalone = false;
  let recurrenceScopeTrigger = null;
  let noteDraft = null;
  let pendingNoteDeleteId = null;
  let noteDeleteTrigger = null;
  let deleteAllDataTrigger = null;
  let noteFocusRestore = null;
  const noteSaveTimers = new Map();
  const expandedNoteIds = new Set();
  const issuedIds = new Set();
  const todayAtLaunch = getMoscowDate();
  const calendarUiState = {
    today: todayAtLaunch,
    weekStart: getWeekStart(todayAtLaunch),
    selectedDate: todayAtLaunch,
    dayScrollTop: 0,
    undatedCollapsed: (window.innerWidth ?? 1280) >= 768 && (window.innerWidth ?? 1280) <= 1023,
  };
  const allTasksUiState = {
    weekStart: getWeekStart(todayAtLaunch),
  };

  function isPlainObject(value) {
    if (value === null || typeof value !== "object") {
      return false;
    }

    const prototype = Object.getPrototypeOf(value);
    return prototype === null || Object.prototype.toString.call(value) === "[object Object]";
  }

  function cloneValue(value) {
    if (typeof structuredClone === "function") {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  function createEmptyState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      tasks: [],
      recurrenceSeries: [],
      recurrenceExceptions: [],
      recurringHistory: [],
      archive: [],
      notes: [],
      settings: {
        timeZone: TIME_ZONE,
        weekStartsOn: 1,
      },
      meta: {
        lastRolloverWeekStart: null,
        dismissedHints: [],
      },
    };
  }

  function isCalendarDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }

  function parseCalendarDate(value) {
    if (!isCalendarDate(value)) {
      throw new TypeError(`Некорректная календарная дата: ${String(value)}`);
    }

    const [year, month, day] = value.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }

  function formatCalendarDate(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      throw new TypeError("Ожидался корректный объект Date");
    }

    const year = String(date.getUTCFullYear()).padStart(4, "0");
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function addCalendarDays(value, amount) {
    if (!Number.isInteger(amount)) {
      throw new TypeError("Количество дней должно быть целым числом");
    }

    const date = parseCalendarDate(value);
    date.setUTCDate(date.getUTCDate() + amount);
    return formatCalendarDate(date);
  }

  function getCalendarWeekday(value) {
    const weekday = parseCalendarDate(value).getUTCDay();
    return weekday === 0 ? 7 : weekday;
  }

  function getWeekStart(value) {
    return addCalendarDays(value, 1 - getCalendarWeekday(value));
  }

  function getWeekDates(value) {
    const monday = getWeekStart(value);
    return Array.from({ length: 7 }, (_, index) => addCalendarDays(monday, index));
  }

  function compareCalendarDates(left, right) {
    if (!isCalendarDate(left) || !isCalendarDate(right)) {
      throw new TypeError("Для сравнения нужны даты в формате YYYY-MM-DD");
    }

    return left === right ? 0 : left < right ? -1 : 1;
  }

  function getMoscowDate(now = new Date()) {
    const instant = now instanceof Date ? now : new Date(now);
    if (Number.isNaN(instant.getTime())) {
      throw new TypeError("Ожидалась корректная временная метка");
    }

    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(instant);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  }

  function prepareWeeklyRollover(sourceState, currentDate = getMoscowDate()) {
    if (!isCalendarDate(currentDate)) {
      throw new TypeError("Для недельного переноса нужна дата в формате YYYY-MM-DD");
    }

    const weekStart = getWeekStart(currentDate);
    if (sourceState.meta.lastRolloverWeekStart === weekStart) {
      return {
        shouldSave: false,
        movedCount: 0,
        weekStart,
        state: cloneValue(sourceState),
      };
    }

    const nextState = cloneValue(sourceState);
    let movedCount = 0;

    for (const task of nextState.tasks) {
      const taskDate = task.date;
      const createdDate = taskDate === null ? getMoscowDate(task.createdAt) : null;
      const shouldMove = taskDate === null
        ? compareCalendarDates(createdDate, weekStart) < 0
        : compareCalendarDates(taskDate, weekStart) < 0;

      if (!shouldMove) {
        continue;
      }

      task.date = weekStart;
      task.hour = null;
      movedCount += 1;
    }

    nextState.meta.lastRolloverWeekStart = weekStart;
    return {
      shouldSave: true,
      movedCount,
      weekStart,
      state: nextState,
    };
  }

  function getMoscowHour(now = new Date()) {
    const instant = now instanceof Date ? now : new Date(now);
    if (Number.isNaN(instant.getTime())) {
      throw new TypeError("Ожидалась корректная временная метка");
    }

    const hourPart = new Intl.DateTimeFormat("en-GB", {
      timeZone: TIME_ZONE,
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instant)
      .find((part) => part.type === "hour");
    return Number(hourPart?.value ?? 0);
  }

  function capitalize(value) {
    return value ? `${value[0].toUpperCase()}${value.slice(1)}` : value;
  }

  function formatDateWithOptions(value, options) {
    return new Intl.DateTimeFormat("ru-RU", { ...options, timeZone: "UTC" }).format(
      parseCalendarDate(value),
    );
  }

  function formatSelectedDate(value) {
    return capitalize(
      formatDateWithOptions(value, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    );
  }

  function formatCompactDate(value) {
    return formatDateWithOptions(value, { day: "numeric", month: "short" });
  }

  function formatWeekdayShort(value) {
    return formatDateWithOptions(value, { weekday: "short" }).replace(".", "");
  }

  function formatWeekRange(weekStart) {
    const weekEnd = addCalendarDays(weekStart, 6);
    const startDate = parseCalendarDate(weekStart);
    const endDate = parseCalendarDate(weekEnd);
    const sameMonth =
      startDate.getUTCFullYear() === endDate.getUTCFullYear() &&
      startDate.getUTCMonth() === endDate.getUTCMonth();

    if (sameMonth) {
      const endPart = formatDateWithOptions(weekEnd, {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      return `${startDate.getUTCDate()}–${endPart}`;
    }

    return `${formatDateWithOptions(weekStart, {
      day: "numeric",
      month: "short",
    })} — ${formatDateWithOptions(weekEnd, {
      day: "numeric",
      month: "short",
      year: "numeric",
    })}`;
  }

  function isNullableCalendarDate(value) {
    return value === null || isCalendarDate(value);
  }

  function isHour(value) {
    return value === null || (Number.isInteger(value) && value >= 0 && value <= 23);
  }

  function isFiniteOrder(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function isIsoTimestamp(value) {
    return typeof value === "string" && value.includes("T") && !Number.isNaN(Date.parse(value));
  }

  function validateState(candidate) {
    const errors = [];
    const requireValue = (condition, path, message) => {
      if (!condition) {
        errors.push(`${path}: ${message}`);
      }
    };

    if (!isPlainObject(candidate)) {
      return { valid: false, errors: ["state: ожидался объект"] };
    }

    requireValue(
      candidate.schemaVersion === SCHEMA_VERSION,
      "schemaVersion",
      `поддерживается только версия ${SCHEMA_VERSION}`,
    );

    const collectionNames = [
      "tasks",
      "recurrenceSeries",
      "recurrenceExceptions",
      "recurringHistory",
      "archive",
      "notes",
    ];

    for (const name of collectionNames) {
      requireValue(Array.isArray(candidate[name]), name, "ожидался массив");
    }

    function validateTask(task, path) {
      if (!isPlainObject(task)) {
        errors.push(`${path}: ожидался объект задачи`);
        return;
      }

      requireValue(typeof task.id === "string" && task.id.length > 0, `${path}.id`, "обязательная строка");
      requireValue(
        typeof task.title === "string" && task.title.length <= TITLE_LIMIT,
        `${path}.title`,
        `строка не длиннее ${TITLE_LIMIT} символов`,
      );
      requireValue(
        typeof task.description === "string" && task.description.length <= DESCRIPTION_LIMIT,
        `${path}.description`,
        `строка не длиннее ${DESCRIPTION_LIMIT} символов`,
      );
      requireValue(isNullableCalendarDate(task.date), `${path}.date`, "ожидалась дата YYYY-MM-DD или null");
      requireValue(isHour(task.hour), `${path}.hour`, "ожидался целый час 0–23 или null");
      if (task.date === null) {
        requireValue(task.hour === null, `${path}.hour`, "у задачи без даты час должен быть null");
      }
      requireValue(TASK_TYPES.has(task.taskType), `${path}.taskType`, "неподдерживаемый тип задачи");
      requireValue(PRIORITIES.has(task.priority), `${path}.priority`, "неподдерживаемый приоритет");
      requireValue(isFiniteOrder(task.order), `${path}.order`, "ожидалось конечное число");
      requireValue(isIsoTimestamp(task.createdAt), `${path}.createdAt`, "ожидалась ISO-метка");
      requireValue(isIsoTimestamp(task.updatedAt), `${path}.updatedAt`, "ожидалась ISO-метка");
    }

    function validateSeries(series, path) {
      if (!isPlainObject(series)) {
        errors.push(`${path}: ожидался объект серии`);
        return;
      }

      requireValue(typeof series.id === "string" && series.id.length > 0, `${path}.id`, "обязательная строка");
      requireValue(typeof series.title === "string", `${path}.title`, "ожидалась строка");
      requireValue(
        typeof series.description === "string" && series.description.length <= DESCRIPTION_LIMIT,
        `${path}.description`,
        `строка не длиннее ${DESCRIPTION_LIMIT} символов`,
      );
      requireValue(isCalendarDate(series.startDate), `${path}.startDate`, "ожидалась дата YYYY-MM-DD");
      requireValue(isHour(series.hour), `${path}.hour`, "ожидался целый час 0–23 или null");
      requireValue(TASK_TYPES.has(series.taskType), `${path}.taskType`, "неподдерживаемый тип задачи");
      requireValue(PRIORITIES.has(series.priority), `${path}.priority`, "неподдерживаемый приоритет");
      requireValue(isFiniteOrder(series.defaultOrder), `${path}.defaultOrder`, "ожидалось конечное число");
      requireValue(FREQUENCIES.has(series.frequency), `${path}.frequency`, "неподдерживаемая частота");
      requireValue(Array.isArray(series.weekdays), `${path}.weekdays`, "ожидался массив");

      if (Array.isArray(series.weekdays)) {
        const uniqueWeekdays = new Set(series.weekdays);
        requireValue(
          series.weekdays.every((day) => Number.isInteger(day) && day >= 1 && day <= 7),
          `${path}.weekdays`,
          "допустимы только числа 1–7",
        );
        requireValue(uniqueWeekdays.size === series.weekdays.length, `${path}.weekdays`, "дни не должны повторяться");
        if (series.frequency === "weekly") {
          requireValue(series.weekdays.length > 0, `${path}.weekdays`, "для недельной серии нужен хотя бы один день");
        }
      }

      requireValue(END_MODES.has(series.endMode), `${path}.endMode`, "неподдерживаемый режим окончания");
      requireValue(isNullableCalendarDate(series.endDate), `${path}.endDate`, "ожидалась дата YYYY-MM-DD или null");
      if (series.endMode === "never") {
        requireValue(series.endDate === null, `${path}.endDate`, "для бессрочной серии должно быть null");
      }
      if (series.endMode === "onDate") {
        requireValue(isCalendarDate(series.endDate), `${path}.endDate`, "для серии с окончанием дата обязательна");
        if (isCalendarDate(series.startDate) && isCalendarDate(series.endDate)) {
          requireValue(series.endDate >= series.startDate, `${path}.endDate`, "дата окончания раньше даты начала");
        }
      }
      requireValue(isIsoTimestamp(series.createdAt), `${path}.createdAt`, "ожидалась ISO-метка");
      requireValue(isIsoTimestamp(series.updatedAt), `${path}.updatedAt`, "ожидалась ISO-метка");
    }

    function validateException(exception, path) {
      if (!isPlainObject(exception)) {
        errors.push(`${path}: ожидался объект исключения`);
        return;
      }

      requireValue(typeof exception.id === "string" && exception.id.length > 0, `${path}.id`, "обязательная строка");
      requireValue(typeof exception.seriesId === "string" && exception.seriesId.length > 0, `${path}.seriesId`, "обязательная строка");
      requireValue(isCalendarDate(exception.originalDate), `${path}.originalDate`, "ожидалась дата YYYY-MM-DD");
      requireValue(isCalendarDate(exception.effectiveDate), `${path}.effectiveDate`, "ожидалась дата YYYY-MM-DD");
      requireValue(isHour(exception.hour), `${path}.hour`, "ожидался целый час 0–23 или null");
      requireValue(exception.titleOverride === null || typeof exception.titleOverride === "string", `${path}.titleOverride`, "ожидалась строка или null");
      requireValue(
        exception.descriptionOverride === null ||
          (typeof exception.descriptionOverride === "string" && exception.descriptionOverride.length <= DESCRIPTION_LIMIT),
        `${path}.descriptionOverride`,
        `ожидалась строка не длиннее ${DESCRIPTION_LIMIT} символов или null`,
      );
      requireValue(exception.taskTypeOverride === null || TASK_TYPES.has(exception.taskTypeOverride), `${path}.taskTypeOverride`, "неподдерживаемый тип или не null");
      requireValue(exception.priorityOverride === null || PRIORITIES.has(exception.priorityOverride), `${path}.priorityOverride`, "неподдерживаемый приоритет или не null");
      requireValue(exception.order === null || isFiniteOrder(exception.order), `${path}.order`, "ожидалось конечное число или null");
      requireValue(EXCEPTION_STATES.has(exception.state), `${path}.state`, "неподдерживаемое состояние");
      requireValue(exception.completedAt === null || isIsoTimestamp(exception.completedAt), `${path}.completedAt`, "ожидалась ISO-метка или null");
      if (exception.state === "completed") {
        requireValue(isIsoTimestamp(exception.completedAt), `${path}.completedAt`, "для выполненного экземпляра метка обязательна");
      }
      requireValue(isIsoTimestamp(exception.updatedAt), `${path}.updatedAt`, "ожидалась ISO-метка");
    }

    function validateHistoryItem(item, path) {
      if (!isPlainObject(item)) {
        errors.push(`${path}: ожидался объект истории`);
        return;
      }

      requireValue(typeof item.id === "string" && item.id.length > 0, `${path}.id`, "обязательная строка");
      requireValue(typeof item.sourceSeriesId === "string" && item.sourceSeriesId.length > 0, `${path}.sourceSeriesId`, "обязательная строка");
      requireValue(isCalendarDate(item.originalDate), `${path}.originalDate`, "ожидалась дата YYYY-MM-DD");
      requireValue(isCalendarDate(item.effectiveDate), `${path}.effectiveDate`, "ожидалась дата YYYY-MM-DD");
      requireValue(isHour(item.hour), `${path}.hour`, "ожидался целый час 0–23 или null");
      requireValue(typeof item.title === "string", `${path}.title`, "ожидалась строка");
      requireValue(
        typeof item.description === "string" && item.description.length <= DESCRIPTION_LIMIT,
        `${path}.description`,
        `строка не длиннее ${DESCRIPTION_LIMIT} символов`,
      );
      requireValue(TASK_TYPES.has(item.taskType), `${path}.taskType`, "неподдерживаемый тип задачи");
      requireValue(PRIORITIES.has(item.priority), `${path}.priority`, "неподдерживаемый приоритет");
      requireValue(isFiniteOrder(item.order), `${path}.order`, "ожидалось конечное число");
      requireValue(isIsoTimestamp(item.completedAt), `${path}.completedAt`, "ожидалась ISO-метка");
    }

    function validateNote(note, path) {
      if (!isPlainObject(note)) {
        errors.push(`${path}: ожидался объект заметки`);
        return;
      }

      requireValue(typeof note.id === "string" && note.id.length > 0, `${path}.id`, "обязательная строка");
      requireValue(typeof note.title === "string", `${path}.title`, "ожидалась строка");
      requireValue(typeof note.body === "string", `${path}.body`, "ожидалась строка");
      if (typeof note.title === "string") {
        requireValue(note.title.length <= TITLE_LIMIT, `${path}.title`, `не более ${TITLE_LIMIT} символов`);
      }
      if (typeof note.body === "string") {
        requireValue(note.body.length <= DESCRIPTION_LIMIT, `${path}.body`, `не более ${DESCRIPTION_LIMIT} символов`);
      }
      if (note.titleMode !== undefined) {
        requireValue(NOTE_TITLE_MODES.has(note.titleMode), `${path}.titleMode`, "ожидалось auto или manual");
      }
      requireValue(isIsoTimestamp(note.createdAt), `${path}.createdAt`, "ожидалась ISO-метка");
      requireValue(isIsoTimestamp(note.updatedAt), `${path}.updatedAt`, "ожидалась ISO-метка");
    }

    if (Array.isArray(candidate.tasks)) {
      candidate.tasks.forEach((task, index) => validateTask(task, `tasks[${index}]`));
    }
    if (Array.isArray(candidate.recurrenceSeries)) {
      candidate.recurrenceSeries.forEach((series, index) => validateSeries(series, `recurrenceSeries[${index}]`));
    }
    if (Array.isArray(candidate.recurrenceExceptions)) {
      candidate.recurrenceExceptions.forEach((exception, index) => validateException(exception, `recurrenceExceptions[${index}]`));
    }
    if (Array.isArray(candidate.recurringHistory)) {
      candidate.recurringHistory.forEach((item, index) => validateHistoryItem(item, `recurringHistory[${index}]`));
    }
    if (Array.isArray(candidate.archive)) {
      candidate.archive.forEach((item, index) => {
        const path = `archive[${index}]`;
        validateTask(item, path);
        if (isPlainObject(item)) {
          requireValue(isNullableCalendarDate(item.originalDate), `${path}.originalDate`, "ожидалась дата YYYY-MM-DD или null");
          requireValue(isHour(item.originalHour), `${path}.originalHour`, "ожидался целый час 0–23 или null");
          requireValue(isIsoTimestamp(item.completedAt), `${path}.completedAt`, "ожидалась ISO-метка");
        }
      });
    }
    if (Array.isArray(candidate.notes)) {
      candidate.notes.forEach((note, index) => validateNote(note, `notes[${index}]`));
    }

    requireValue(isPlainObject(candidate.settings), "settings", "ожидался объект");
    if (isPlainObject(candidate.settings)) {
      requireValue(candidate.settings.timeZone === TIME_ZONE, "settings.timeZone", `ожидалось ${TIME_ZONE}`);
      requireValue(candidate.settings.weekStartsOn === 1, "settings.weekStartsOn", "неделя должна начинаться в понедельник");
    }

    requireValue(isPlainObject(candidate.meta), "meta", "ожидался объект");
    if (isPlainObject(candidate.meta)) {
      requireValue(isNullableCalendarDate(candidate.meta.lastRolloverWeekStart), "meta.lastRolloverWeekStart", "ожидалась дата YYYY-MM-DD или null");
      requireValue(Array.isArray(candidate.meta.dismissedHints), "meta.dismissedHints", "ожидался массив");
      if (Array.isArray(candidate.meta.dismissedHints)) {
        requireValue(candidate.meta.dismissedHints.every((hint) => typeof hint === "string"), "meta.dismissedHints", "все подсказки должны быть строками");
      }
    }

    const allItems = collectionNames.flatMap((name) =>
      Array.isArray(candidate[name]) ? candidate[name] : [],
    );
    const seenIds = new Set();
    for (const item of allItems) {
      if (!isPlainObject(item) || typeof item.id !== "string") {
        continue;
      }
      requireValue(!seenIds.has(item.id), "id", `идентификатор ${item.id} повторяется`);
      seenIds.add(item.id);
    }

    if (Array.isArray(candidate.recurrenceSeries) && Array.isArray(candidate.recurrenceExceptions)) {
      const seriesIds = new Set(candidate.recurrenceSeries.map((series) => series?.id));
      const exceptionKeys = new Set();
      for (const exception of candidate.recurrenceExceptions) {
        if (!isPlainObject(exception)) {
          continue;
        }
        requireValue(seriesIds.has(exception.seriesId), "recurrenceExceptions.seriesId", "серия не найдена");
        const key = `${exception.seriesId}|${exception.originalDate}`;
        requireValue(!exceptionKeys.has(key), "recurrenceExceptions", "для даты серии найдено больше одного исключения");
        exceptionKeys.add(key);
      }
    }

    return { valid: errors.length === 0, errors };
  }

  function createStateRepository(storage) {
    return Object.freeze({
      read() {
        let rawValue;
        try {
          rawValue = storage.getItem(STORAGE_KEY);
        } catch (error) {
          return { status: "unavailable", error };
        }

        if (rawValue === null) {
          return { status: "empty", state: createEmptyState() };
        }

        let parsed;
        try {
          parsed = JSON.parse(rawValue);
        } catch (error) {
          return { status: "corrupt", error, rawValue };
        }

        const validation = validateState(parsed);
        if (!validation.valid) {
          return { status: "unsupported", errors: validation.errors, rawValue };
        }

        return { status: "loaded", state: cloneValue(parsed) };
      },

      write(nextState) {
        const validation = validateState(nextState);
        if (!validation.valid) {
          return { ok: false, reason: "validation", errors: validation.errors };
        }

        let serialized;
        try {
          serialized = JSON.stringify(nextState);
        } catch (error) {
          return { ok: false, reason: "serialization", error };
        }

        try {
          storage.setItem(STORAGE_KEY, serialized);
          return { ok: true };
        } catch (error) {
          return { ok: false, reason: "storage", error };
        }
      },

      remove() {
        try {
          storage.removeItem(STORAGE_KEY);
          return { ok: true };
        } catch (error) {
          return { ok: false, reason: "storage", error };
        }
      },
    });
  }

  function collectStateIds(state) {
    const ids = new Set();
    for (const name of [
      "tasks",
      "recurrenceSeries",
      "recurrenceExceptions",
      "recurringHistory",
      "archive",
      "notes",
    ]) {
      if (!Array.isArray(state?.[name])) {
        continue;
      }
      for (const item of state[name]) {
        if (typeof item?.id === "string") {
          ids.add(item.id);
        }
      }
    }
    return ids;
  }

  function createUniqueId(prefix = "item", state = appState) {
    const safePrefix = String(prefix).replace(/[^a-z0-9_-]/gi, "").slice(0, 24) || "item";
    const occupiedIds = collectStateIds(state);
    let id;

    do {
      if (globalThis.crypto?.randomUUID) {
        id = `${safePrefix}_${globalThis.crypto.randomUUID()}`;
      } else {
        fallbackIdCounter += 1;
        id = `${safePrefix}_${Date.now().toString(36)}_${fallbackIdCounter.toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      }
    } while (occupiedIds.has(id) || issuedIds.has(id));

    issuedIds.add(id);
    return id;
  }

  function generateTaskTitle(description) {
    if (typeof description !== "string") {
      return "Новая задача";
    }

    const trimmed = description.trim();
    const firstPart = trimmed.split(/[.!?;\n]/, 1)[0].replace(/\s+/g, " ").trim();
    let title = firstPart
      .replace(/^(?:нужно|надо|необходимо|следует|задача|хочу)(?=\s|:|$)\s*:?[\s—–-]*/iu, "")
      .replace(/^[\s,:;.!?—–-]+/u, "")
      .trim();

    if (!title) {
      return "Новая задача";
    }

    if (title.length > GENERATED_TITLE_LIMIT) {
      const candidate = title.slice(0, GENERATED_TITLE_LIMIT + 1);
      const lastSpace = candidate.lastIndexOf(" ");
      title = (lastSpace > 0 ? candidate.slice(0, lastSpace) : title.slice(0, GENERATED_TITLE_LIMIT))
        .replace(/[\s,:;.!?—–-]+$/u, "")
        .trim();
      title = `${title}…`;
    }

    return capitalize(title) || "Новая задача";
  }

  function normalizeTaskDraft(draft) {
    const date = typeof draft?.date === "string" && draft.date !== "" ? draft.date : null;
    const rawHour = draft?.hour;
    const hour =
      date === null || rawHour === null || rawHour === undefined || rawHour === ""
        ? null
        : Number(rawHour);

    return {
      description: typeof draft?.description === "string" ? draft.description : "",
      date,
      hour,
      taskType: typeof draft?.taskType === "string" ? draft.taskType : "work",
      priority: typeof draft?.priority === "string" ? draft.priority : "none",
    };
  }

  function validateTaskDraft(draft) {
    const value = normalizeTaskDraft(draft);
    const errors = {};

    if (value.description.trim().length === 0) {
      errors.description = "Опишите задачу — это поле обязательно.";
    } else if (value.description.length > DESCRIPTION_LIMIT) {
      errors.description = `Описание не может быть длиннее ${DESCRIPTION_LIMIT} символов.`;
    }
    if (value.date !== null && !isCalendarDate(value.date)) {
      errors.date = "Укажите корректную календарную дату.";
    }
    if (value.hour !== null && !isHour(value.hour)) {
      errors.hour = "Выберите целый час от 00:00 до 23:00.";
    }
    if (!TASK_TYPES.has(value.taskType)) {
      errors.taskType = "Выберите тип задачи.";
    }
    if (!PRIORITIES.has(value.priority)) {
      errors.priority = "Выберите срочность задачи.";
    }

    return { valid: Object.keys(errors).length === 0, errors, value };
  }

  function normalizeRecurrenceDraft(draft) {
    const recurrence = ["none", "daily", "weekly", "weekdays"].includes(draft?.recurrence)
      ? draft.recurrence
      : "none";
    const endMode = draft?.endMode === "onDate" ? "onDate" : "never";
    const weekdays = Array.isArray(draft?.weekdays)
      ? [...new Set(draft.weekdays.map(Number))].sort((left, right) => left - right)
      : [];
    return {
      ...normalizeTaskDraft(draft),
      recurrence,
      weekdays,
      endMode,
      endDate: endMode === "onDate" && typeof draft?.endDate === "string" ? draft.endDate : null,
    };
  }

  function validateRecurrenceDraft(draft) {
    const value = normalizeRecurrenceDraft(draft);
    const base = validateTaskDraft(value);
    const errors = { ...base.errors };
    if (value.recurrence !== "none") {
      if (value.date === null) {
        errors.date = "Для повторяющейся задачи укажите дату начала.";
      }
      if (value.endMode === "onDate") {
        if (!isCalendarDate(value.endDate)) {
          errors.endDate = "Укажите корректную дату окончания.";
        } else if (isCalendarDate(value.date) && value.endDate < value.date) {
          errors.endDate = "Дата окончания не может быть раньше даты начала.";
        }
      }
      if (value.recurrence === "weekly" && value.weekdays.length !== 1) {
        errors.weekdays = "Для еженедельной задачи выберите ровно один день.";
      }
      if (value.recurrence === "weekdays" && value.weekdays.length === 0) {
        errors.weekdays = "Выберите хотя бы один день недели.";
      }
      if (value.weekdays.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) {
        errors.weekdays = "Выберите корректные дни недели.";
      }
    }
    return { valid: Object.keys(errors).length === 0, errors, value };
  }

  function seriesOccursOnDate(series, date) {
    if (!isCalendarDate(date) || date < series.startDate) {
      return false;
    }
    if (series.endMode === "onDate" && date > series.endDate) {
      return false;
    }
    return series.frequency === "daily" || series.weekdays.includes(getCalendarWeekday(date));
  }

  function buildRecurringInstance(series, originalDate, exception = null) {
    const effectiveDate = exception?.effectiveDate ?? originalDate;
    return {
      id: `recurring:${series.id}:${originalDate}`,
      seriesId: series.id,
      originalDate,
      date: effectiveDate,
      hour: exception ? exception.hour : series.hour,
      title: exception?.titleOverride ?? series.title,
      description: exception?.descriptionOverride ?? series.description,
      taskType: exception?.taskTypeOverride ?? series.taskType,
      priority: exception?.priorityOverride ?? series.priority,
      order: exception?.order ?? series.defaultOrder,
      createdAt: series.createdAt,
      updatedAt: exception?.updatedAt ?? series.updatedAt,
      isRecurring: true,
      recurrenceState: exception?.state ?? "active",
      completedAt: exception?.completedAt ?? null,
    };
  }

  function generateRecurringInstances(rangeStart, rangeEnd, state = appState) {
    if (!isCalendarDate(rangeStart) || !isCalendarDate(rangeEnd) || rangeEnd < rangeStart) {
      return [];
    }
    const instances = [];
    const emittedKeys = new Set();
    const exceptionsByKey = new Map(
      state.recurrenceExceptions.map((item) => [`${item.seriesId}|${item.originalDate}`, item]),
    );
    for (const series of state.recurrenceSeries) {
      let cursor = rangeStart < series.startDate ? series.startDate : rangeStart;
      const lastDate = series.endMode === "onDate" && series.endDate < rangeEnd ? series.endDate : rangeEnd;
      while (cursor <= lastDate) {
        if (seriesOccursOnDate(series, cursor)) {
          const exception = exceptionsByKey.get(`${series.id}|${cursor}`) ?? null;
          const instance = buildRecurringInstance(series, cursor, exception);
          if (instance.recurrenceState !== "cancelled" && instance.date >= rangeStart && instance.date <= rangeEnd) {
            instances.push(instance);
            emittedKeys.add(`${series.id}|${cursor}`);
          }
        }
        cursor = addCalendarDays(cursor, 1);
      }
      for (const exception of state.recurrenceExceptions) {
        const key = `${series.id}|${exception.originalDate}`;
        if (
          exception.seriesId === series.id &&
          !emittedKeys.has(key) &&
          exception.state !== "cancelled" &&
          exception.effectiveDate >= rangeStart &&
          exception.effectiveDate <= rangeEnd &&
          seriesOccursOnDate(series, exception.originalDate)
        ) {
          instances.push(buildRecurringInstance(series, exception.originalDate, exception));
          emittedKeys.add(key);
        }
      }
    }
    return instances;
  }

  function getCalendarItemsForDate(state, date) {
    return [
      ...state.tasks.filter((task) => task.date === date),
      ...generateRecurringInstances(date, date, state),
      ...getRecurringHistoryForRange(date, date, state),
    ];
  }

  function getNextTaskOrder(state, date, hour) {
    const orders = (date === null ? state.tasks.filter((task) => task.date === null) : getCalendarItemsForDate(state, date))
      .filter((task) => task.hour === hour)
      .map((task) => task.order)
      .filter(isFiniteOrder);
    return orders.length === 0 ? ORDER_STEP : Math.max(...orders) + ORDER_STEP;
  }

  function createOrdinaryTask(draft) {
    const validation = validateTaskDraft(draft);
    if (!validation.valid) {
      return { ok: false, reason: "validation", errors: validation.errors };
    }

    const now = new Date().toISOString();
    const task = {
      id: createUniqueId("task"),
      title: generateTaskTitle(validation.value.description),
      description: validation.value.description,
      date: validation.value.date,
      hour: validation.value.hour,
      taskType: validation.value.taskType,
      priority: validation.value.priority,
      order: getNextTaskOrder(appState, validation.value.date, validation.value.hour),
      createdAt: now,
      updatedAt: now,
    };

    const result = updateState((draftState) => {
      draftState.tasks.push(task);
    });
    return result.ok ? { ok: true, task: cloneValue(task) } : result;
  }

  function createRecurrenceSeries(draft) {
    const validation = validateRecurrenceDraft(draft);
    if (!validation.valid || validation.value.recurrence === "none") {
      return {
        ok: false,
        reason: "validation",
        errors: validation.value.recurrence === "none"
          ? { recurrence: "Выберите правило повторения." }
          : validation.errors,
      };
    }
    const value = validation.value;
    const now = new Date().toISOString();
    const series = {
      id: createUniqueId("series"),
      title: generateTaskTitle(value.description),
      description: value.description,
      startDate: value.date,
      hour: value.hour,
      taskType: value.taskType,
      priority: value.priority,
      defaultOrder: getNextTaskOrder(appState, value.date, value.hour),
      frequency: value.recurrence === "daily" ? "daily" : "weekly",
      weekdays: value.recurrence === "daily" ? [] : value.weekdays,
      endMode: value.endMode,
      endDate: value.endMode === "onDate" ? value.endDate : null,
      createdAt: now,
      updatedAt: now,
    };
    const result = updateState((draftState) => {
      draftState.recurrenceSeries.push(series);
    });
    return result.ok ? { ok: true, series: cloneValue(series) } : result;
  }

  function findRecurrenceSeries(seriesId, state = appState) {
    return state.recurrenceSeries.find((series) => series.id === seriesId) ?? null;
  }

  function findRecurrenceException(seriesId, originalDate, state = appState) {
    return state.recurrenceExceptions.find(
      (item) => item.seriesId === seriesId && item.originalDate === originalDate,
    ) ?? null;
  }

  function findRecurringInstance(seriesId, originalDate, state = appState) {
    const series = findRecurrenceSeries(seriesId, state);
    if (!series || !seriesOccursOnDate(series, originalDate)) {
      return null;
    }
    const exception = findRecurrenceException(seriesId, originalDate, state);
    return buildRecurringInstance(series, originalDate, exception);
  }

  function createExceptionRecord(series, originalDate) {
    return {
      id: createUniqueId("exception"),
      seriesId: series.id,
      originalDate,
      effectiveDate: originalDate,
      hour: series.hour,
      titleOverride: null,
      descriptionOverride: null,
      taskTypeOverride: null,
      priorityOverride: null,
      order: null,
      state: "active",
      completedAt: null,
      updatedAt: new Date().toISOString(),
    };
  }

  function upsertRecurrenceException(state, seriesId, originalDate, mutator) {
    const series = findRecurrenceSeries(seriesId, state);
    if (!series) {
      return null;
    }
    let exception = findRecurrenceException(seriesId, originalDate, state);
    if (!exception) {
      exception = createExceptionRecord(series, originalDate);
      state.recurrenceExceptions.push(exception);
    }
    mutator(exception, series);
    exception.updatedAt = new Date().toISOString();
    return exception;
  }

  function historyItemFromInstance(instance) {
    return {
      id: createUniqueId("history"),
      sourceSeriesId: instance.seriesId,
      originalDate: instance.originalDate,
      effectiveDate: instance.date,
      hour: instance.hour,
      title: instance.title,
      description: instance.description,
      taskType: instance.taskType,
      priority: instance.priority,
      order: instance.order,
      completedAt: instance.completedAt,
    };
  }

  function getRecurringHistoryForRange(rangeStart, rangeEnd, state = appState) {
    return state.recurringHistory
      .filter((item) => item.effectiveDate >= rangeStart && item.effectiveDate <= rangeEnd)
      .map((item) => ({
        id: `history:${item.id}`,
        historyId: item.id,
        seriesId: item.sourceSeriesId,
        originalDate: item.originalDate,
        date: item.effectiveDate,
        hour: item.hour,
        title: item.title,
        description: item.description,
        taskType: item.taskType,
        priority: item.priority,
        order: item.order,
        createdAt: item.completedAt,
        updatedAt: item.completedAt,
        isRecurring: true,
        isHistory: true,
        recurrenceState: "completed",
        completedAt: item.completedAt,
      }));
  }

  function validateRecurringEditDraft(draft) {
    const base = validateTaskEditDraft(draft);
    const recurrence = validateRecurrenceDraft({
      ...draft,
      recurrence: draft.recurrence,
      weekdays: draft.weekdays,
      endMode: draft.endMode,
      endDate: draft.endDate,
    });
    return {
      valid: base.valid && recurrence.valid && recurrence.value.recurrence !== "none",
      errors: { ...base.errors, ...recurrence.errors },
      value: { ...recurrence.value, title: base.value.title },
    };
  }

  function applyRecurringEdit(seriesId, originalDate, draft, scope) {
    const validation = validateRecurringEditDraft(draft);
    if (!validation.valid || !["this", "future", "all"].includes(scope)) {
      return { ok: false, reason: "validation", errors: validation.errors };
    }
    const current = findRecurringInstance(seriesId, originalDate);
    if (!current) {
      return { ok: false, reason: "not-found" };
    }
    const value = validation.value;
    const now = new Date().toISOString();
    const result = updateState((state) => {
      const series = findRecurrenceSeries(seriesId, state);
      if (!series) return;
      if (scope === "this") {
        upsertRecurrenceException(state, seriesId, originalDate, (exception) => {
          exception.effectiveDate = value.date;
          exception.hour = value.hour;
          exception.titleOverride = value.title === series.title ? null : value.title;
          exception.descriptionOverride = value.description === series.description ? null : value.description;
          exception.taskTypeOverride = value.taskType === series.taskType ? null : value.taskType;
          exception.priorityOverride = value.priority === series.priority ? null : value.priority;
        });
        return;
      }

      for (const exception of state.recurrenceExceptions.filter(
        (item) => item.seriesId === seriesId && item.state === "completed",
      )) {
        exception.titleOverride ??= series.title;
        exception.descriptionOverride ??= series.description;
        exception.taskTypeOverride ??= series.taskType;
        exception.priorityOverride ??= series.priority;
      }

      const nextFields = {
        title: value.title,
        description: value.description,
        startDate: scope === "all" && value.date === current.date ? series.startDate : value.date,
        hour: value.hour,
        taskType: value.taskType,
        priority: value.priority,
        frequency: value.recurrence === "daily" ? "daily" : "weekly",
        weekdays: value.recurrence === "daily" ? [] : value.weekdays,
        endMode: value.endMode,
        endDate: value.endMode === "onDate" ? value.endDate : null,
        updatedAt: now,
      };

      if (scope === "all") {
        Object.assign(series, nextFields);
        return;
      }

      if (originalDate <= series.startDate) {
        for (const exception of state.recurrenceExceptions.filter(
          (item) => item.seriesId === seriesId && item.state === "completed",
        )) {
          state.recurringHistory.push(historyItemFromInstance(buildRecurringInstance(series, exception.originalDate, exception)));
        }
        state.recurrenceExceptions = state.recurrenceExceptions.filter((item) => item.seriesId !== seriesId);
        Object.assign(series, nextFields);
        return;
      }

      series.endMode = "onDate";
      series.endDate = addCalendarDays(originalDate, -1);
      series.updatedAt = now;
      const newSeries = {
        ...series,
        ...nextFields,
        id: createUniqueId("series"),
        defaultOrder: current.order,
        createdAt: now,
      };
      state.recurrenceSeries.push(newSeries);
      state.recurrenceExceptions = state.recurrenceExceptions.filter((exception) => {
        if (exception.seriesId !== seriesId || exception.originalDate < originalDate) return true;
        if (exception.state === "completed") {
          const instance = buildRecurringInstance(series, exception.originalDate, exception);
          state.recurringHistory.push(historyItemFromInstance(instance));
        }
        return false;
      });
    });
    return result.ok ? { ok: true } : result;
  }

  function deleteRecurring(seriesId, originalDate, scope) {
    if (!["this", "future", "all"].includes(scope) || !findRecurringInstance(seriesId, originalDate)) {
      return { ok: false, reason: "not-found" };
    }
    return updateState((state) => {
      const series = findRecurrenceSeries(seriesId, state);
      if (!series) return;
      if (scope === "this") {
        upsertRecurrenceException(state, seriesId, originalDate, (exception) => {
          exception.state = "cancelled";
          exception.completedAt = null;
        });
        return;
      }
      const deleteWholeSeries = scope === "all" || (scope === "future" && originalDate <= series.startDate);
      if (scope === "future") {
        if (!deleteWholeSeries) {
          series.endMode = "onDate";
          series.endDate = addCalendarDays(originalDate, -1);
          series.updatedAt = new Date().toISOString();
        }
      }
      for (const exception of state.recurrenceExceptions.filter(
        (item) => item.seriesId === seriesId && (scope === "all" || item.originalDate >= originalDate),
      )) {
        if (exception.state === "completed") {
          state.recurringHistory.push(historyItemFromInstance(buildRecurringInstance(series, exception.originalDate, exception)));
        }
      }
      state.recurrenceExceptions = state.recurrenceExceptions.filter(
        (item) => item.seriesId !== seriesId || (!deleteWholeSeries && scope === "future" && item.originalDate < originalDate),
      );
      if (deleteWholeSeries) {
        state.recurrenceSeries = state.recurrenceSeries.filter((item) => item.id !== seriesId);
      }
    });
  }

  function toggleRecurringCompletion(seriesId, originalDate) {
    const current = findRecurringInstance(seriesId, originalDate);
    if (!current || current.isHistory) {
      return { ok: false, reason: "not-found" };
    }
    const completing = current.recurrenceState !== "completed";
    const result = updateState((state) => {
      upsertRecurrenceException(state, seriesId, originalDate, (exception, series) => {
        exception.state = completing ? "completed" : "active";
        exception.completedAt = completing ? new Date().toISOString() : null;
        if (completing) {
          exception.effectiveDate = current.date;
          exception.hour = current.hour;
          exception.order = current.order;
          exception.titleOverride = current.title;
          exception.descriptionOverride = current.description;
          exception.taskTypeOverride = current.taskType;
          exception.priorityOverride = current.priority;
        } else {
          exception.titleOverride = current.title === series.title ? null : current.title;
          exception.descriptionOverride = current.description === series.description ? null : current.description;
          exception.taskTypeOverride = current.taskType === series.taskType ? null : current.taskType;
          exception.priorityOverride = current.priority === series.priority ? null : current.priority;
        }
      });
    });
    return result.ok ? { ok: true, completed: completing } : result;
  }

  function convertTaskToRecurrence(taskId, draft) {
    const task = findOrdinaryTask(taskId);
    const validation = validateRecurringEditDraft(draft);
    if (!task || !validation.valid) {
      return { ok: false, reason: task ? "validation" : "not-found", errors: validation.errors };
    }
    const value = validation.value;
    const now = new Date().toISOString();
    const series = {
      id: createUniqueId("series"), title: value.title, description: value.description,
      startDate: value.date, hour: value.hour, taskType: value.taskType, priority: value.priority,
      defaultOrder: task.order, frequency: value.recurrence === "daily" ? "daily" : "weekly",
      weekdays: value.recurrence === "daily" ? [] : value.weekdays,
      endMode: value.endMode, endDate: value.endMode === "onDate" ? value.endDate : null,
      createdAt: now, updatedAt: now,
    };
    const result = updateState((state) => {
      state.recurrenceSeries.push(series);
      state.tasks = state.tasks.filter((item) => item.id !== taskId);
    });
    return result.ok ? { ok: true, series: cloneValue(series) } : result;
  }

  function showToast(message, options = {}) {
    if (!appToast) {
      return;
    }
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
    }
    appToast.replaceChildren();
    const text = document.createElement("span");
    text.textContent = message;
    appToast.append(text);
    if (options.actionLabel && typeof options.onAction === "function") {
      const actionButton = document.createElement("button");
      actionButton.type = "button";
      actionButton.className = "toast-action";
      actionButton.textContent = options.actionLabel;
      actionButton.addEventListener(
        "click",
        () => {
          if (toastTimer !== null) {
            window.clearTimeout(toastTimer);
            toastTimer = null;
          }
          appToast.hidden = true;
          options.onAction();
        },
        { once: true },
      );
      appToast.append(actionButton);
    }
    appToast.hidden = false;
    toastTimer = window.setTimeout(() => {
      appToast.hidden = true;
      toastTimer = null;
    }, options.duration ?? 3000);
  }

  function setTaskHourAvailability() {
    if (!taskDateInput || !taskHourInput) {
      return;
    }
    const hasDate = taskDateInput.value !== "";
    taskHourInput.disabled = !hasDate;
    if (!hasDate) {
      taskHourInput.value = "";
    }
  }

  function getSelectedWeekdays() {
    return [...(taskCreateForm?.querySelectorAll('[name="weekday"]:checked') ?? [])]
      .map((input) => Number(input.value));
  }

  function selectStartWeekdayIfNeeded() {
    if (!taskCreateForm || !isCalendarDate(taskDateInput?.value) || getSelectedWeekdays().length > 0) {
      return;
    }
    const checkbox = taskCreateForm.querySelector(
      `[name="weekday"][value="${getCalendarWeekday(taskDateInput.value)}"]`,
    );
    if (checkbox) {
      checkbox.checked = true;
    }
  }

  function updateRecurrenceControls() {
    const mode = taskRecurrenceInput?.value ?? "none";
    const isRecurring = mode !== "none";
    const usesWeekdays = mode === "weekly" || mode === "weekdays";
    if (taskRecurrenceEndModeField) {
      taskRecurrenceEndModeField.hidden = !isRecurring;
    }
    if (taskWeekdaysFieldset) {
      taskWeekdaysFieldset.hidden = !usesWeekdays;
    }
    if (usesWeekdays) {
      selectStartWeekdayIfNeeded();
      if (taskWeekdaysHelp) {
        taskWeekdaysHelp.textContent = mode === "weekly"
          ? "Выберите ровно один день недели."
          : "Выберите один или несколько дней недели.";
      }
    }
    const endsOnDate = isRecurring && taskRecurrenceEndModeInput?.value === "onDate";
    if (taskRecurrenceEndDateField) {
      taskRecurrenceEndDateField.hidden = !endsOnDate;
    }
    if (taskRecurrenceEndDateInput) {
      taskRecurrenceEndDateInput.required = endsOnDate;
      taskRecurrenceEndDateInput.min = taskDateInput?.value ?? "";
      if (!endsOnDate) {
        taskRecurrenceEndDateInput.value = "";
      }
    }
  }

  function clearTaskFormErrors() {
    for (const [input, errorElement] of [
      [taskDescriptionInput, taskDescriptionError],
      [taskDateInput, taskDateError],
      [taskRecurrenceEndDateInput, taskRecurrenceEndDateError],
      [taskWeekdaysFieldset, taskWeekdaysError],
    ]) {
      input?.removeAttribute("aria-invalid");
      if (errorElement) {
        errorElement.textContent = "";
        errorElement.hidden = true;
      }
    }
    if (taskSubmitError) {
      taskSubmitError.textContent = "";
      taskSubmitError.hidden = true;
    }
  }

  function showTaskFormErrors(errors) {
    clearTaskFormErrors();
    const fields = [
      { key: "description", input: taskDescriptionInput, error: taskDescriptionError },
      { key: "date", input: taskDateInput, error: taskDateError },
      { key: "hour", input: taskHourInput },
      { key: "taskType", input: taskCreateForm?.querySelector('[name="taskType"]') },
      { key: "priority", input: taskPriorityInput },
      { key: "endDate", input: taskRecurrenceEndDateInput, error: taskRecurrenceEndDateError },
      { key: "weekdays", input: taskWeekdaysFieldset, error: taskWeekdaysError },
      { key: "recurrence", input: taskRecurrenceInput },
    ];
    let firstInvalid = null;

    for (const field of fields) {
      const message = errors[field.key];
      if (!message) {
        continue;
      }
      field.input?.setAttribute("aria-invalid", "true");
      if (field.error) {
        field.error.textContent = message;
        field.error.hidden = false;
      } else if (taskSubmitError) {
        taskSubmitError.textContent = message;
        taskSubmitError.hidden = false;
      }
      firstInvalid ??= field.input;
    }

    firstInvalid?.focus({ preventScroll: true });
  }

  function updateDescriptionCount() {
    if (taskDescriptionInput && taskDescriptionCount) {
      taskDescriptionCount.textContent = `${taskDescriptionInput.value.length} / ${DESCRIPTION_LIMIT}`;
    }
  }

  function openTaskCreateDialog({ date, hour = null, trigger = null } = {}) {
    if (!taskCreateOverlay || !taskCreateForm || isDataBlocked) {
      return;
    }

    taskDialogTrigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
    taskCreateForm.reset();
    clearTaskFormErrors();
    taskDateInput.value = isCalendarDate(date) ? date : "";
    setTaskHourAvailability();
    taskHourInput.value = isHour(hour) && hour !== null && taskDateInput.value ? String(hour) : "";
    taskPriorityInput.value = "none";
    taskRecurrenceInput.value = "none";
    taskRecurrenceEndModeInput.value = "never";
    updateRecurrenceControls();
    updateDescriptionCount();
    taskCreateOverlay.hidden = false;
    document.body.classList.add("is-modal-open");
    taskDescriptionInput.focus({ preventScroll: true });
  }

  function closeTaskCreateDialog({ restoreFocus = true } = {}) {
    if (!taskCreateOverlay || taskCreateOverlay.hidden) {
      return;
    }
    taskCreateOverlay.hidden = true;
    document.body.classList.remove("is-modal-open");
    clearTaskFormErrors();
    if (restoreFocus && taskDialogTrigger instanceof HTMLElement) {
      taskDialogTrigger.focus({ preventScroll: true });
    }
    taskDialogTrigger = null;
  }

  function getTaskDraftFromForm() {
    const taskType = taskCreateForm?.querySelector('[name="taskType"]:checked')?.value ?? "work";
    return {
      description: taskDescriptionInput?.value ?? "",
      date: taskDateInput?.value ?? "",
      hour: taskHourInput?.value ?? "",
      taskType,
      priority: taskPriorityInput?.value ?? "none",
      recurrence: taskRecurrenceInput?.value ?? "none",
      weekdays: getSelectedWeekdays(),
      endMode: taskRecurrenceEndModeInput?.value ?? "never",
      endDate: taskRecurrenceEndDateInput?.value ?? "",
    };
  }

  function revealCreatedTask(task) {
    if (!dayTimelineScroll || task.date !== calendarUiState.selectedDate) {
      return;
    }
    if (task.hour === null) {
      dayTimelineScroll.scrollTop = 0;
    } else {
      const slot = hourGrid?.querySelector(`[data-hour="${task.hour}"]`);
      if (slot) {
        dayTimelineScroll.scrollTop +=
          slot.getBoundingClientRect().top - dayTimelineScroll.getBoundingClientRect().top;
      }
    }
    calendarUiState.dayScrollTop = dayTimelineScroll.scrollTop;
  }

  function findOrdinaryTask(taskId) {
    return appState.tasks.find((task) => task.id === taskId) ?? null;
  }

  function validateTaskEditDraft(draft) {
    const baseValidation = validateTaskDraft(draft);
    const title = typeof draft?.title === "string" ? draft.title : "";
    const errors = { ...baseValidation.errors };
    if (title.length > TITLE_LIMIT) {
      errors.title = `Название не может быть длиннее ${TITLE_LIMIT} символов.`;
    }
    return {
      valid: Object.keys(errors).length === 0,
      errors,
      value: { ...baseValidation.value, title },
    };
  }

  function updateOrdinaryTask(taskId, draft) {
    const validation = validateTaskEditDraft(draft);
    if (!validation.valid) {
      return { ok: false, reason: "validation", errors: validation.errors };
    }
    const currentTask = findOrdinaryTask(taskId);
    if (!currentTask) {
      return { ok: false, reason: "not-found" };
    }

    const updatedTask = {
      ...currentTask,
      title: validation.value.title,
      description: validation.value.description,
      date: validation.value.date,
      hour: validation.value.hour,
      taskType: validation.value.taskType,
      priority: validation.value.priority,
      order:
        currentTask.date === validation.value.date && currentTask.hour === validation.value.hour
          ? currentTask.order
          : getNextTaskOrder(appState, validation.value.date, validation.value.hour),
      updatedAt: new Date().toISOString(),
    };
    const result = updateState((draftState) => {
      const index = draftState.tasks.findIndex((task) => task.id === taskId);
      if (index >= 0) {
        draftState.tasks[index] = updatedTask;
      }
    });
    return result.ok ? { ok: true, task: cloneValue(updatedTask) } : result;
  }

  function deleteOrdinaryTask(taskId) {
    if (!findOrdinaryTask(taskId)) {
      return { ok: false, reason: "not-found" };
    }
    return updateState((draftState) => {
      draftState.tasks = draftState.tasks.filter((task) => task.id !== taskId);
    });
  }

  function completeOrdinaryTask(taskId) {
    const task = findOrdinaryTask(taskId);
    if (!task) {
      return { ok: false, reason: "not-found" };
    }
    const completedAt = new Date().toISOString();
    const archiveItem = {
      ...task,
      originalDate: task.date,
      originalHour: task.hour,
      completedAt,
    };
    const result = updateState((draftState) => {
      draftState.tasks = draftState.tasks.filter((item) => item.id !== taskId);
      draftState.archive.push(archiveItem);
    });
    return result.ok ? { ok: true, archiveItem: cloneValue(archiveItem) } : result;
  }

  function undoOrdinaryTaskCompletion(taskId) {
    const archiveItem = appState.archive.find((item) => item.id === taskId);
    if (!archiveItem) {
      return { ok: false, reason: "not-found" };
    }
    const {
      originalDate,
      originalHour,
      completedAt: _completedAt,
      ...storedTask
    } = archiveItem;
    const restoredTask = {
      ...storedTask,
      date: originalDate,
      hour: originalHour,
      updatedAt: new Date().toISOString(),
    };
    const result = updateState((draftState) => {
      draftState.archive = draftState.archive.filter((item) => item.id !== taskId);
      draftState.tasks.push(restoredTask);
    });
    return result.ok ? { ok: true, task: cloneValue(restoredTask) } : result;
  }

  function deleteArchivedTask(taskId) {
    if (!appState.archive.some((item) => item.id === taskId)) {
      return { ok: false, reason: "not-found" };
    }
    return updateState((draftState) => {
      draftState.archive = draftState.archive.filter((item) => item.id !== taskId);
    });
  }

  function restoreArchivedTask(taskId, destination) {
    const archiveItem = appState.archive.find((item) => item.id === taskId);
    if (!archiveItem) {
      return { ok: false, reason: "not-found" };
    }
    const date = destination?.date ?? null;
    const hour = destination?.hour ?? null;
    if (!isNullableCalendarDate(date) || !isHour(hour) || (date === null && hour !== null)) {
      return { ok: false, reason: "validation" };
    }

    const {
      originalDate: _originalDate,
      originalHour: _originalHour,
      completedAt: _completedAt,
      ...storedTask
    } = archiveItem;
    const restoredTask = {
      ...storedTask,
      date,
      hour,
      order: getNextTaskOrder(appState, date, hour),
      updatedAt: new Date().toISOString(),
    };
    const result = updateState((draftState) => {
      draftState.archive = draftState.archive.filter((item) => item.id !== taskId);
      draftState.tasks.push(restoredTask);
    });
    return result.ok ? { ok: true, task: cloneValue(restoredTask) } : result;
  }

  function clearArchiveRestoreErrors() {
    for (const [field, error] of [
      [archiveRestoreDestinationFieldset, archiveRestoreDestinationError],
      [archiveRestoreDateInput, archiveRestoreDateError],
    ]) {
      field?.removeAttribute("aria-invalid");
      if (error) {
        error.textContent = "";
        error.hidden = true;
      }
    }
    if (archiveRestoreSubmitError) {
      archiveRestoreSubmitError.textContent = "";
      archiveRestoreSubmitError.hidden = true;
    }
  }

  function updateArchiveRestoreControls() {
    const destination = archiveRestoreForm?.querySelector('[name="restoreDestination"]:checked')?.value;
    const usesDate = destination === "dated";
    if (archiveRestoreDateInput) {
      archiveRestoreDateInput.disabled = !usesDate;
      archiveRestoreDateInput.required = usesDate;
      if (!usesDate) {
        archiveRestoreDateInput.value = "";
      }
    }
    if (archiveRestoreHourInput) {
      archiveRestoreHourInput.disabled = !usesDate;
      if (!usesDate) {
        archiveRestoreHourInput.value = "";
      }
    }
  }

  function openArchiveRestoreDialog(taskId, trigger) {
    const item = appState.archive.find((archiveItem) => archiveItem.id === taskId);
    if (!item || !archiveRestoreOverlay || !archiveRestoreForm) {
      return;
    }
    pendingArchiveRestoreId = taskId;
    archiveRestoreTrigger = trigger instanceof HTMLElement ? trigger : null;
    archiveRestoreForm.reset();
    clearArchiveRestoreErrors();
    updateArchiveRestoreControls();
    if (archiveRestoreTaskName) {
      archiveRestoreTaskName.textContent = `«${item.title.trim() || "Без названия"}»`;
    }
    archiveRestoreOverlay.hidden = false;
    document.body.classList.add("is-modal-open");
    archiveRestoreForm.querySelector('[name="restoreDestination"]')?.focus({ preventScroll: true });
  }

  function closeArchiveRestoreDialog({ restoreFocus = true } = {}) {
    if (!archiveRestoreOverlay || archiveRestoreOverlay.hidden) {
      return;
    }
    archiveRestoreOverlay.hidden = true;
    document.body.classList.remove("is-modal-open");
    clearArchiveRestoreErrors();
    pendingArchiveRestoreId = null;
    if (restoreFocus && archiveRestoreTrigger?.isConnected) {
      archiveRestoreTrigger.focus({ preventScroll: true });
    }
    archiveRestoreTrigger = null;
  }

  function getArchiveRestoreDestination() {
    const mode = archiveRestoreForm?.querySelector('[name="restoreDestination"]:checked')?.value ?? "";
    const errors = {};
    if (mode !== "dated" && mode !== "today" && mode !== "undated") {
      errors.destination = "Выберите, куда восстановить задачу.";
    }
    const dateValue = archiveRestoreDateInput?.value ?? "";
    if (mode === "dated" && !isCalendarDate(dateValue)) {
      errors.date = "Выберите дату восстановления.";
    }
    return {
      valid: Object.keys(errors).length === 0,
      errors,
      value: {
        date: mode === "dated" ? dateValue : mode === "today" ? getMoscowDate() : null,
        hour: mode === "dated" && archiveRestoreHourInput?.value !== ""
          ? Number(archiveRestoreHourInput.value)
          : null,
      },
    };
  }

  function showArchiveRestoreErrors(errors) {
    clearArchiveRestoreErrors();
    if (errors.destination && archiveRestoreDestinationError) {
      archiveRestoreDestinationFieldset?.setAttribute("aria-invalid", "true");
      archiveRestoreDestinationError.textContent = errors.destination;
      archiveRestoreDestinationError.hidden = false;
      archiveRestoreForm?.querySelector('[name="restoreDestination"]')?.focus({ preventScroll: true });
      return;
    }
    if (errors.date && archiveRestoreDateError) {
      archiveRestoreDateInput?.setAttribute("aria-invalid", "true");
      archiveRestoreDateError.textContent = errors.date;
      archiveRestoreDateError.hidden = false;
      archiveRestoreDateInput?.focus({ preventScroll: true });
    }
  }

  function openArchiveDeleteConfirmation(taskId, trigger) {
    const item = appState.archive.find((archiveItem) => archiveItem.id === taskId);
    if (!item || !archiveDeleteOverlay || !archiveDeleteMessage) {
      return;
    }
    pendingArchiveDeleteId = taskId;
    archiveDeleteTrigger = trigger instanceof HTMLElement ? trigger : null;
    archiveDeleteMessage.textContent = `«${item.title.trim() || "Без названия"}»`;
    archiveDeleteOverlay.hidden = false;
    archiveDeleteConfirmButton?.focus({ preventScroll: true });
  }

  function closeArchiveDeleteConfirmation({ restoreFocus = true } = {}) {
    if (!archiveDeleteOverlay || archiveDeleteOverlay.hidden) {
      return;
    }
    archiveDeleteOverlay.hidden = true;
    pendingArchiveDeleteId = null;
    if (restoreFocus && archiveDeleteTrigger?.isConnected) {
      archiveDeleteTrigger.focus({ preventScroll: true });
    }
    archiveDeleteTrigger = null;
  }

  function compareTaskOrder(left, right) {
    return (
      left.order - right.order ||
      left.createdAt.localeCompare(right.createdAt) ||
      left.id.localeCompare(right.id)
    );
  }

  function getContainerTasks(state, date, hour, excludedTaskId = null) {
    return state.tasks
      .filter(
        (task) =>
          task.id !== excludedTaskId && task.date === date && task.hour === hour,
      )
      .sort(compareTaskOrder);
  }

  function getCalendarContainerItems(state, date, hour, excludedItemId = null) {
    const items = date === null
      ? state.tasks.filter((task) => task.date === null)
      : getCalendarItemsForDate(state, date);
    return items
      .filter((item) => item.id !== excludedItemId && item.hour === hour)
      .sort(compareTaskOrder);
  }

  function hasOrderCollision(tasks) {
    const orders = new Set();
    for (const task of tasks) {
      if (!Number.isInteger(task.order) || orders.has(task.order)) {
        return true;
      }
      orders.add(task.order);
    }
    return false;
  }

  function renumberTasks(tasks) {
    tasks.forEach((task, index) => {
      task.order = (index + 1) * ORDER_STEP;
    });
  }

  function setCalendarItemOrder(state, item, order) {
    item.order = order;
    if (!item.isRecurring) {
      const task = state.tasks.find((candidate) => candidate.id === item.id);
      if (task) {
        task.order = order;
      }
      return;
    }
    const exception = state.recurrenceExceptions.find(
      (candidate) =>
        candidate.seriesId === item.seriesId && candidate.originalDate === item.originalDate,
    );
    if (exception) {
      exception.order = order;
      return;
    }
    const series = state.recurrenceSeries.find((candidate) => candidate.id === item.seriesId);
    if (series) {
      series.defaultOrder = order;
    }
  }

  function renumberCalendarItems(state, items) {
    items.forEach((item, index) => {
      setCalendarItemOrder(state, item, (index + 1) * ORDER_STEP);
    });
  }

  function normalizeCalendarContainerOrder(state, date, hour) {
    const items = getCalendarContainerItems(state, date, hour);
    if (hasOrderCollision(items)) {
      renumberCalendarItems(state, items);
    }
    return items;
  }

  function normalizeContainerOrder(state, date, hour) {
    const tasks = getContainerTasks(state, date, hour);
    if (hasOrderCollision(tasks)) {
      renumberTasks(tasks);
    }
    return tasks;
  }

  function getInsertionOrder(tasks, insertionIndex) {
    const previous = tasks[insertionIndex - 1] ?? null;
    const next = tasks[insertionIndex] ?? null;
    if (!previous && !next) {
      return ORDER_STEP;
    }
    if (!previous) {
      return next.order - ORDER_STEP;
    }
    if (!next) {
      return previous.order + ORDER_STEP;
    }
    const candidate = Math.floor((previous.order + next.order) / 2);
    return candidate > previous.order && candidate < next.order ? candidate : null;
  }

  function moveOrdinaryTask(taskId, destination) {
    const currentTask = findOrdinaryTask(taskId);
    const date = destination?.date === null ? null : destination?.date;
    const hour = date === null ? null : (destination?.hour ?? null);
    const beforeTaskId = destination?.beforeTaskId ?? null;

    if (!currentTask) {
      return { ok: false, reason: "not-found" };
    }
    if (!isNullableCalendarDate(date) || !isHour(hour)) {
      return { ok: false, reason: "validation" };
    }

    const source = { date: currentTask.date, hour: currentTask.hour };
    const result = updateState((draftState) => {
      const task = draftState.tasks.find((item) => item.id === taskId);
      if (!task) {
        return;
      }

      normalizeCalendarContainerOrder(draftState, source.date, source.hour);
      let targetTasks = getCalendarContainerItems(draftState, date, hour, taskId);
      if (hasOrderCollision(targetTasks)) {
        renumberCalendarItems(draftState, targetTasks);
        targetTasks = getCalendarContainerItems(draftState, date, hour, taskId);
      }

      let insertionIndex = beforeTaskId
        ? targetTasks.findIndex((item) => item.id === beforeTaskId)
        : targetTasks.length;
      if (insertionIndex < 0) {
        insertionIndex = targetTasks.length;
      }

      let nextOrder = getInsertionOrder(targetTasks, insertionIndex);
      if (nextOrder === null) {
        targetTasks.splice(insertionIndex, 0, task);
        renumberCalendarItems(draftState, targetTasks);
        nextOrder = task.order;
      }

      task.date = date;
      task.hour = hour;
      task.order = nextOrder;
      task.updatedAt = new Date().toISOString();
    });

    return result.ok
      ? { ok: true, task: cloneValue(findOrdinaryTask(taskId)) }
      : result;
  }

  function parseRecurringInstanceId(instanceId) {
    if (typeof instanceId !== "string" || !instanceId.startsWith("recurring:")) return null;
    const parts = instanceId.split(":");
    return parts.length === 3 ? { seriesId: parts[1], originalDate: parts[2] } : null;
  }

  function moveRecurringInstance(instanceId, destination) {
    const ref = parseRecurringInstanceId(instanceId);
    const current = ref ? findRecurringInstance(ref.seriesId, ref.originalDate) : null;
    const date = destination?.date;
    const hour = destination?.hour ?? null;
    if (!current || current.isHistory || !isCalendarDate(date) || !isHour(hour)) {
      return { ok: false, reason: "validation" };
    }
    const result = updateState((state) => {
      normalizeCalendarContainerOrder(state, current.date, current.hour);
      let targetItems = getCalendarContainerItems(state, date, hour, instanceId);
      if (hasOrderCollision(targetItems)) {
        renumberCalendarItems(state, targetItems);
        targetItems = getCalendarContainerItems(state, date, hour, instanceId);
      }
      let index = destination.beforeTaskId
        ? targetItems.findIndex((item) => item.id === destination.beforeTaskId)
        : targetItems.length;
      if (index < 0) index = targetItems.length;
      let order = getInsertionOrder(targetItems, index);
      if (order === null) {
        targetItems.splice(index, 0, current);
        renumberCalendarItems(state, targetItems);
        order = current.order;
      }
      upsertRecurrenceException(state, ref.seriesId, ref.originalDate, (exception) => {
        exception.effectiveDate = date;
        exception.hour = hour;
        exception.order = order;
      });
    });
    return result.ok ? { ok: true } : result;
  }

  function setEditSaveStatus(state, message) {
    if (!taskEditSaveStatus) {
      return;
    }
    taskEditSaveStatus.dataset.state = state;
    taskEditSaveStatus.textContent = message;
  }

  function updateEditCharacterCounts() {
    if (taskEditNameInput && taskEditNameCount) {
      taskEditNameCount.textContent = `${taskEditNameInput.value.length} / ${TITLE_LIMIT}`;
    }
    if (taskEditDescriptionInput && taskEditDescriptionCount) {
      taskEditDescriptionCount.textContent = `${taskEditDescriptionInput.value.length} / ${DESCRIPTION_LIMIT}`;
    }
  }

  function setEditHourAvailability() {
    if (!taskEditDateInput || !taskEditHourInput) {
      return;
    }
    const hasDate = taskEditDateInput.value !== "";
    taskEditHourInput.disabled = !hasDate;
    if (!hasDate) {
      taskEditHourInput.value = "";
    }
    if (taskWeekEarlierButton && taskWeekLaterButton) {
      taskWeekEarlierButton.disabled = !hasDate;
      taskWeekLaterButton.disabled = !hasDate;
    }
  }

  function clearTaskEditErrors() {
    for (const [input, errorElement] of [
      [taskEditNameInput, taskEditNameError],
      [taskEditDescriptionInput, taskEditDescriptionError],
      [taskEditDateInput, taskEditDateError],
      [taskEditRecurrenceEndDateInput, taskEditRecurrenceEndDateError],
      [taskEditWeekdaysFieldset, taskEditWeekdaysError],
    ]) {
      input?.removeAttribute("aria-invalid");
      if (errorElement) {
        errorElement.textContent = "";
        errorElement.hidden = true;
      }
    }
    if (taskEditSubmitError) {
      taskEditSubmitError.textContent = "";
      taskEditSubmitError.hidden = true;
    }
  }

  function showTaskEditErrors(errors) {
    clearTaskEditErrors();
    const fields = [
      { key: "title", input: taskEditNameInput, error: taskEditNameError },
      {
        key: "description",
        input: taskEditDescriptionInput,
        error: taskEditDescriptionError,
      },
      { key: "date", input: taskEditDateInput, error: taskEditDateError },
      { key: "hour", input: taskEditHourInput },
      {
        key: "taskType",
        input: taskEditForm?.querySelector('[name="editTaskType"]'),
      },
      { key: "priority", input: taskEditPriorityInput },
      { key: "endDate", input: taskEditRecurrenceEndDateInput, error: taskEditRecurrenceEndDateError },
      { key: "weekdays", input: taskEditWeekdaysFieldset, error: taskEditWeekdaysError },
    ];
    let firstInvalid = null;
    for (const field of fields) {
      const message = errors[field.key];
      if (!message) {
        continue;
      }
      field.input?.setAttribute("aria-invalid", "true");
      if (field.error) {
        field.error.textContent = message;
        field.error.hidden = false;
      } else if (taskEditSubmitError) {
        taskEditSubmitError.textContent = message;
        taskEditSubmitError.hidden = false;
      }
      firstInvalid ??= field.input;
    }
    firstInvalid?.focus({ preventScroll: true });
  }

  function getTaskEditDraftFromForm() {
    return {
      title: taskEditNameInput?.value ?? "",
      description: taskEditDescriptionInput?.value ?? "",
      date: taskEditDateInput?.value ?? "",
      hour: taskEditHourInput?.value ?? "",
      taskType:
        taskEditForm?.querySelector('[name="editTaskType"]:checked')?.value ?? "work",
      priority: taskEditPriorityInput?.value ?? "none",
      recurrence: taskEditRecurrenceInput?.value ?? "none",
      weekdays: [...(taskEditForm?.querySelectorAll('[name="editWeekday"]:checked') ?? [])].map((input) => Number(input.value)),
      endMode: taskEditRecurrenceEndModeInput?.value ?? "never",
      endDate: taskEditRecurrenceEndDateInput?.value ?? "",
    };
  }

  function updateEditRecurrenceControls() {
    const mode = taskEditRecurrenceInput?.value ?? "none";
    const recurring = mode !== "none";
    const weekly = mode === "weekly" || mode === "weekdays";
    if (taskEditRecurrenceEndModeField) taskEditRecurrenceEndModeField.hidden = !recurring;
    if (taskEditWeekdaysFieldset) taskEditWeekdaysFieldset.hidden = !weekly;
    if (weekly && taskEditDateInput?.value) {
      const checked = taskEditForm?.querySelectorAll('[name="editWeekday"]:checked') ?? [];
      if (checked.length === 0) {
        const input = taskEditForm.querySelector(`[name="editWeekday"][value="${getCalendarWeekday(taskEditDateInput.value)}"]`);
        if (input) input.checked = true;
      }
    }
    if (taskEditRecurrenceEndDateField) {
      taskEditRecurrenceEndDateField.hidden = !recurring || taskEditRecurrenceEndModeInput?.value !== "onDate";
    }
    if (taskEditRecurrenceEndDateInput) {
      taskEditRecurrenceEndDateInput.min = taskEditDateInput?.value ?? "";
    }
    if (editingRecurringRef && taskEditRecurrenceInput) {
      taskEditRecurrenceInput.querySelector('option[value="none"]').disabled = true;
    }
  }

  function saveTaskEditNow() {
    if (!editingTaskId || !editIsDirty) {
      return { ok: true, skipped: true };
    }
    if (editSaveTimer !== null) {
      window.clearTimeout(editSaveTimer);
      editSaveTimer = null;
    }

    editSaveAttemptCount += 1;
    const draft = getTaskEditDraftFromForm();
    const validation = draft.recurrence === "none"
      ? validateTaskEditDraft(draft)
      : validateRecurringEditDraft(draft);
    if (!validation.valid) {
      showTaskEditErrors(validation.errors);
      setEditSaveStatus("error", "Не удалось сохранить");
      return { ok: false, reason: "validation", errors: validation.errors };
    }

    clearTaskEditErrors();
    const result = draft.recurrence === "none"
      ? updateOrdinaryTask(editingTaskId, validation.value)
      : convertTaskToRecurrence(editingTaskId, validation.value);
    if (!result.ok) {
      setEditSaveStatus("error", "Не удалось сохранить");
      if (taskEditSubmitError) {
        taskEditSubmitError.textContent =
          "Не удалось сохранить. Введённые данные оставлены в редакторе.";
        taskEditSubmitError.hidden = false;
      }
      return result;
    }

    editIsDirty = false;
    setEditSaveStatus("saved", "Сохранено");
    return result;
  }

  function scheduleTaskEditSave() {
    if (!editingTaskId && !editingRecurringRef) {
      return;
    }
    editIsDirty = true;
    clearTaskEditErrors();
    setEditSaveStatus("saving", editingRecurringRef ? "Выберите область действия" : "Сохранение…");
    if (editingRecurringRef) {
      return;
    }
    if (editSaveTimer !== null) {
      window.clearTimeout(editSaveTimer);
    }
    editSaveTimer = window.setTimeout(() => {
      editSaveTimer = null;
      saveTaskEditNow();
    }, AUTOSAVE_DELAY);
  }

  function openTaskEditDialog(taskId, trigger = null) {
    const task = findOrdinaryTask(taskId);
    if (!task || !taskEditOverlay || !taskEditForm || isDataBlocked) {
      return;
    }

    if (editSaveTimer !== null) {
      window.clearTimeout(editSaveTimer);
      editSaveTimer = null;
    }
    editingTaskId = task.id;
    editingRecurringRef = null;
    editDialogTrigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
    editIsDirty = false;
    clearTaskEditErrors();
    taskEditNameInput.value = task.title;
    taskEditDescriptionInput.value = task.description;
    taskEditDateInput.value = task.date ?? "";
    taskEditHourInput.value = task.hour === null ? "" : String(task.hour);
    const typeInput = taskEditForm.querySelector(
      `[name="editTaskType"][value="${task.taskType}"]`,
    );
    if (typeInput) {
      typeInput.checked = true;
    }
    taskEditPriorityInput.value = task.priority;
    taskEditRecurrenceInput.value = "none";
    taskEditRecurrenceInput.querySelector('option[value="none"]').disabled = false;
    taskEditRecurrenceEndModeInput.value = "never";
    taskEditRecurrenceEndDateInput.value = "";
    for (const input of taskEditForm.querySelectorAll('[name="editWeekday"]')) input.checked = false;
    if (taskEditHeading) taskEditHeading.textContent = "Изменить задачу";
    if (taskEditQuickWeekActions) taskEditQuickWeekActions.hidden = false;
    updateEditRecurrenceControls();
    setEditHourAvailability();
    updateEditCharacterCounts();
    setEditSaveStatus("saved", "Сохранено");
    taskEditOverlay.hidden = false;
    document.body.classList.add("is-modal-open");
    taskEditNameInput.focus({ preventScroll: true });
    taskEditNameInput.select();
  }

  function openRecurringEditDialog(seriesId, originalDate, trigger = null) {
    const instance = findRecurringInstance(seriesId, originalDate);
    const series = findRecurrenceSeries(seriesId);
    if (!instance || !series || instance.isHistory || !taskEditOverlay || isDataBlocked) return;
    editingTaskId = null;
    editingRecurringRef = { seriesId, originalDate, initialEffectiveDate: instance.date };
    editDialogTrigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
    editIsDirty = false;
    clearTaskEditErrors();
    taskEditNameInput.value = instance.title;
    taskEditDescriptionInput.value = instance.description;
    taskEditDateInput.value = instance.date;
    taskEditHourInput.value = instance.hour === null ? "" : String(instance.hour);
    const typeInput = taskEditForm.querySelector(`[name="editTaskType"][value="${instance.taskType}"]`);
    if (typeInput) typeInput.checked = true;
    taskEditPriorityInput.value = instance.priority;
    taskEditRecurrenceInput.value = series.frequency === "daily" ? "daily" : (series.weekdays.length === 1 ? "weekly" : "weekdays");
    taskEditRecurrenceInput.querySelector('option[value="none"]').disabled = true;
    taskEditRecurrenceEndModeInput.value = series.endMode;
    taskEditRecurrenceEndDateInput.value = series.endDate ?? "";
    for (const input of taskEditForm.querySelectorAll('[name="editWeekday"]')) {
      input.checked = series.weekdays.includes(Number(input.value));
    }
    if (taskEditHeading) taskEditHeading.textContent = "Изменить повторяющуюся задачу";
    if (taskEditQuickWeekActions) taskEditQuickWeekActions.hidden = true;
    setEditHourAvailability();
    updateEditRecurrenceControls();
    updateEditCharacterCounts();
    setEditSaveStatus("saved", "Сохранено");
    taskEditOverlay.hidden = false;
    document.body.classList.add("is-modal-open");
    taskEditNameInput.focus({ preventScroll: true });
    taskEditNameInput.select();
  }

  function openRecurrenceScope(action) {
    if (!editingRecurringRef || !recurrenceScopeOverlay) return;
    recurrenceScopeAction = action;
    recurrenceScopeTitle.textContent = action === "delete" ? "Что удалить?" : "К каким повторениям применить изменения?";
    recurrenceScopeMessage.textContent = action === "delete"
      ? "Удаление нельзя отменить. Выберите область действия."
      : "Выберите, какие экземпляры должны получить изменения.";
    recurrenceScopeWarning.hidden = action !== "edit";
    recurrenceScopeWarning.textContent = "При выборе «Этот и все будущие» будущие индивидуальные изменения будут сброшены.";
    for (const button of recurrenceScopeButtons) {
      button.classList.toggle("danger-button", action === "delete");
      button.classList.toggle("secondary-button", action !== "delete");
    }
    recurrenceScopeOverlay.hidden = false;
    recurrenceScopeButtons[0]?.focus({ preventScroll: true });
  }

  function openRecurringDeleteScope(seriesId, originalDate, trigger = null) {
    const instance = findRecurringInstance(seriesId, originalDate);
    if (!instance || instance.isHistory || isDataBlocked) {
      return;
    }
    editingTaskId = null;
    editingRecurringRef = { seriesId, originalDate, initialEffectiveDate: instance.date };
    recurrenceScopeStandalone = true;
    recurrenceScopeTrigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
    document.body.classList.add("is-modal-open");
    openRecurrenceScope("delete");
  }

  function closeRecurrenceScope({ restoreFocus = true, keepReference = false } = {}) {
    if (recurrenceScopeOverlay) recurrenceScopeOverlay.hidden = true;
    recurrenceScopeAction = null;
    if (recurrenceScopeStandalone) {
      document.body.classList.remove("is-modal-open");
      if (restoreFocus && recurrenceScopeTrigger instanceof HTMLElement && recurrenceScopeTrigger.isConnected) {
        recurrenceScopeTrigger.focus({ preventScroll: true });
      }
      if (!keepReference) {
        editingRecurringRef = null;
      }
      recurrenceScopeStandalone = false;
      recurrenceScopeTrigger = null;
    } else {
      taskEditDoneButton?.focus({ preventScroll: true });
    }
  }

  function closeTaskEditDialog({ restoreFocus = true, force = false } = {}) {
    if (!taskEditOverlay || taskEditOverlay.hidden) {
      return true;
    }
    if (!force && editingRecurringRef && editIsDirty) {
      openRecurrenceScope("edit");
      return false;
    }
    if (!force && editIsDirty) {
      const result = saveTaskEditNow();
      if (!result.ok) {
        return false;
      }
    }
    if (editSaveTimer !== null) {
      window.clearTimeout(editSaveTimer);
      editSaveTimer = null;
    }
    taskEditOverlay.hidden = true;
    document.body.classList.remove("is-modal-open");
    clearTaskEditErrors();
    editingTaskId = null;
    editingRecurringRef = null;
    editIsDirty = false;
    if (restoreFocus && editDialogTrigger instanceof HTMLElement && editDialogTrigger.isConnected) {
      editDialogTrigger.focus({ preventScroll: true });
    }
    editDialogTrigger = null;
    return true;
  }

  function shiftEditedTaskWeek(offset) {
    if (!Number.isInteger(offset) || !taskEditDateInput?.value) {
      return;
    }
    taskEditDateInput.value = addCalendarDays(taskEditDateInput.value, offset * 7);
    scheduleTaskEditSave();
  }

  function openTaskDeleteConfirmation() {
    if (editingRecurringRef) {
      openRecurrenceScope("delete");
      return;
    }
    if (!editingTaskId || !taskDeleteOverlay) {
      return;
    }
    if (editIsDirty && !saveTaskEditNow().ok) {
      return;
    }
    const task = findOrdinaryTask(editingTaskId);
    if (!task) {
      return;
    }
    taskDeleteMessage.textContent = `«${task.title.trim() || "Без названия"}»`;
    taskDeleteOverlay.hidden = false;
    taskDeleteConfirmButton?.focus({ preventScroll: true });
  }

  function closeTaskDeleteConfirmation({ restoreFocus = true } = {}) {
    if (!taskDeleteOverlay || taskDeleteOverlay.hidden) {
      return;
    }
    taskDeleteOverlay.hidden = true;
    if (restoreFocus) {
      taskDeleteButton?.focus({ preventScroll: true });
    }
  }

  function showStorageError() {
    if (storageError) {
      storageError.hidden = false;
    }
  }

  function hideStorageError() {
    if (storageError) {
      storageError.hidden = true;
    }
  }

  function setApplicationBlocked({ title, message, canReset }) {
    isDataBlocked = true;
    document.body.classList.add("is-data-blocked");
    if (appShell) {
      appShell.inert = true;
    }
    if (dataLoadTitle) {
      dataLoadTitle.textContent = title;
    }
    if (dataLoadMessage) {
      dataLoadMessage.textContent = message;
    }
    if (resetCorruptDataButton) {
      resetCorruptDataButton.hidden = !canReset;
    }
    if (dataLoadBlocker) {
      dataLoadBlocker.hidden = false;
    }
    if (canReset) {
      resetCorruptDataButton?.focus({ preventScroll: true });
    }
  }

  function clearApplicationBlock() {
    isDataBlocked = false;
    document.body.classList.remove("is-data-blocked");
    if (appShell) {
      appShell.inert = false;
    }
    if (dataLoadBlocker) {
      dataLoadBlocker.hidden = true;
    }
  }

  function resetRuntimeToFirstRun() {
    for (const timer of noteSaveTimers.values()) window.clearTimeout(timer);
    noteSaveTimers.clear();
    appState = createEmptyState();
    initialLoadStatus = "empty";
    noteDraft = null;
    expandedNoteIds.clear();
    calendarUiState.today = getMoscowDate();
    calendarUiState.weekStart = getWeekStart(calendarUiState.today);
    calendarUiState.selectedDate = calendarUiState.today;
    calendarUiState.dayScrollTop = 0;
    allTasksUiState.weekStart = calendarUiState.weekStart;
    hideStorageError();
    clearApplicationBlock();
    dispatchStateChange();
  }

  function getTimeZoneOffsetMinutes(date = new Date(), timeZone = TIME_ZONE) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const zonedTimestamp = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second),
    );
    const referenceTimestamp = Math.floor(date.getTime() / 1000) * 1000;
    return Math.round((zonedTimestamp - referenceTimestamp) / 60000);
  }

  function formatTimeZoneOffset(offsetMinutes) {
    const sign = offsetMinutes >= 0 ? "+" : "−";
    const absolute = Math.abs(offsetMinutes);
    const hours = String(Math.floor(absolute / 60)).padStart(2, "0");
    const minutes = String(absolute % 60).padStart(2, "0");
    return `UTC${sign}${hours}:${minutes}`;
  }

  function renderSettings() {
    if (timezoneOffset) {
      timezoneOffset.textContent = formatTimeZoneOffset(getTimeZoneOffsetMinutes());
    }
  }

  function renderFirstRunHints() {
    if (!firstRunHints || isDataBlocked) return;
    const showFirstRun = initialLoadStatus === "empty";
    let visibleCount = 0;
    for (const hintId of FIRST_RUN_HINT_IDS) {
      const hint = firstRunHints.querySelector(`[data-hint-id="${hintId}"]`);
      const dismissed = appState.meta.dismissedHints.includes(hintId);
      if (hint) hint.hidden = !showFirstRun || dismissed;
      if (showFirstRun && !dismissed) visibleCount += 1;
    }
    firstRunHints.hidden = visibleCount === 0;
  }

  function dismissFirstRunHint(hintId) {
    if (!FIRST_RUN_HINT_IDS.includes(hintId)) return { ok: false, reason: "unknown-hint" };
    if (appState.meta.dismissedHints.includes(hintId)) return { ok: true, skipped: true };
    return updateState((state) => {
      state.meta.dismissedHints.push(hintId);
    });
  }

  function openDeleteAllDataDialog(trigger = deleteAllDataButton) {
    if (!deleteAllDataOverlay || isDataBlocked) return;
    deleteAllDataTrigger = trigger;
    deleteAllDataForm?.reset();
    if (deleteAllDataConfirmButton) deleteAllDataConfirmButton.disabled = true;
    if (deleteAllDataError) {
      deleteAllDataError.hidden = true;
      deleteAllDataError.textContent = "";
    }
    deleteAllDataOverlay.hidden = false;
    deleteAllDataConfirmation?.focus({ preventScroll: true });
  }

  function closeDeleteAllDataDialog({ restoreFocus = true } = {}) {
    if (!deleteAllDataOverlay || deleteAllDataOverlay.hidden) return;
    deleteAllDataOverlay.hidden = true;
    deleteAllDataForm?.reset();
    if (deleteAllDataConfirmButton) deleteAllDataConfirmButton.disabled = true;
    if (restoreFocus && deleteAllDataTrigger instanceof HTMLElement && deleteAllDataTrigger.isConnected) {
      deleteAllDataTrigger.focus({ preventScroll: true });
    }
    deleteAllDataTrigger = null;
  }

  function dispatchStateChange() {
    if (typeof window.CustomEvent === "function") {
      window.dispatchEvent(
        new CustomEvent("myweekplanner:statechange", {
          detail: { state: cloneValue(appState) },
        }),
      );
    }
  }

  const repository = createStateRepository(window.localStorage);
  const loadResult = repository.read();
  initialLoadStatus = loadResult.status;

  if (loadResult.status === "loaded" || loadResult.status === "empty") {
    appState = loadResult.state;
  } else if (loadResult.status === "unavailable") {
    showStorageError();
    setApplicationBlocked({
      title: "Не удалось прочитать данные",
      message:
        "Браузер не предоставил доступ к локальному хранилищу. Планировщик заблокирован, чтобы не перезаписать существующие данные.",
      canReset: false,
    });
  } else {
    setApplicationBlocked({
      title: "Не удалось загрузить данные",
      message:
        "Сохранённые данные повреждены или созданы неподдерживаемой версией. Они не были изменены. Чтобы продолжить, удалите их явно.",
      canReset: true,
    });
  }

  function replaceState(nextState) {
    if (isDataBlocked) {
      return { ok: false, reason: "blocked" };
    }

    const preparedState = cloneValue(nextState);
    const result = repository.write(preparedState);
    if (!result.ok) {
      if (result.reason === "storage") {
        showStorageError();
      }
      return result;
    }

    appState = preparedState;
    hideStorageError();
    dispatchStateChange();
    return { ok: true };
  }

  function updateState(mutator) {
    if (typeof mutator !== "function") {
      throw new TypeError("Для изменения состояния нужна функция");
    }
    if (isDataBlocked) {
      return { ok: false, reason: "blocked" };
    }

    const draft = cloneValue(appState);
    mutator(draft);
    return replaceState(draft);
  }

  function runWeeklyRollover(currentDate = getMoscowDate()) {
    const rollover = prepareWeeklyRollover(appState, currentDate);
    if (!rollover.shouldSave) {
      return {
        ok: true,
        processed: false,
        movedCount: 0,
        weekStart: rollover.weekStart,
      };
    }

    const result = replaceState(rollover.state);
    if (!result.ok) {
      return {
        ...result,
        processed: false,
        movedCount: 0,
        weekStart: rollover.weekStart,
      };
    }

    if (rollover.movedCount > 0) {
      showToast(`На понедельник перенесено задач: ${rollover.movedCount}`);
    }

    return {
      ok: true,
      processed: true,
      movedCount: rollover.movedCount,
      weekStart: rollover.weekStart,
    };
  }

  function saveState() {
    return replaceState(appState);
  }

  function getState() {
    return cloneValue(appState);
  }

  function sortCalendarTasks(tasks) {
    return [...tasks].sort((left, right) => {
      const leftCompleted = left.recurrenceState === "completed" ? 1 : 0;
      const rightCompleted = right.recurrenceState === "completed" ? 1 : 0;
      const leftHour = left.hour === null ? 24 : left.hour;
      const rightHour = right.hour === null ? 24 : right.hour;
      return (
        leftCompleted - rightCompleted ||
        leftHour - rightHour ||
        compareTaskOrder(left, right)
      );
    });
  }

  function getTasksForDate(date) {
    return sortCalendarTasks(getCalendarItemsForDate(appState, date));
  }

  function formatTaskHour(hour) {
    return hour === null ? "Без времени" : `${String(hour).padStart(2, "0")}:00`;
  }

  function pluralizeTasks(count) {
    const modulo100 = Math.abs(count) % 100;
    const modulo10 = modulo100 % 10;
    if (modulo100 >= 11 && modulo100 <= 19) return "задач";
    if (modulo10 === 1) return "задача";
    if (modulo10 >= 2 && modulo10 <= 4) return "задачи";
    return "задач";
  }

  function createTaskCard(task, options = {}) {
    const card = document.createElement("article");
    card.className = `task-card task-card--${task.taskType} task-card--${task.priority}`;
    card.dataset.taskId = task.id;
    card.dataset.taskOrder = String(task.order);
    if (task.isRecurring) {
      card.classList.add("task-card--recurring");
      card.dataset.seriesId = task.seriesId;
      card.dataset.originalDate = task.originalDate;
    }
    if (task.recurrenceState === "completed") {
      card.classList.add("is-completed");
    }

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-card-check";
    checkbox.disabled = Boolean(task.isHistory);
    checkbox.checked = task.recurrenceState === "completed";
    checkbox.setAttribute("aria-label", `Отметить задачу «${task.title}» выполненной`);
    checkbox.title = task.isHistory
      ? "Серия удалена — сохранена история выполнения"
      : task.isRecurring ? "Отметить только этот экземпляр" : "Переместить задачу в архив";
    if (task.isRecurring && !task.isHistory) {
      checkbox.dataset.toggleRecurringSeriesId = task.seriesId;
      checkbox.dataset.toggleRecurringDate = task.originalDate;
    } else if (!task.isRecurring) {
      checkbox.dataset.completeTaskId = task.id;
    }

    const main = document.createElement("div");
    main.className = "task-card-main";
    const title = document.createElement("strong");
    title.className = "task-card-title";
    title.textContent = task.title.trim() || "Без названия";

    const description = document.createElement("span");
    description.className = "task-card-description";
    description.textContent = task.description;
    main.append(title, description);

    const tools = document.createElement("div");
    tools.className = "task-card-tools";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "task-edit-button";
    editButton.textContent = "✎";
    editButton.setAttribute("aria-label", `Редактировать задачу «${task.title}»`);
    if (task.isRecurring && task.isHistory) {
      editButton.disabled = true;
      editButton.title = "Исторический выполненный экземпляр доступен только для просмотра";
      tools.append(editButton);
    } else {
      const dragHandle = document.createElement("span");
      dragHandle.className = "task-drag-handle";
      dragHandle.textContent = "⠿";
      dragHandle.draggable = true;
      dragHandle.dataset.dragTaskId = task.id;
      dragHandle.tabIndex = 0;
      dragHandle.setAttribute("role", "button");
      dragHandle.setAttribute("aria-label", `Перетащить задачу «${task.title}»`);
      dragHandle.title = "Перетащить задачу";
      if (task.isRecurring) {
        editButton.dataset.editRecurringSeriesId = task.seriesId;
        editButton.dataset.editRecurringDate = task.originalDate;
        editButton.title = "Редактировать повторяющуюся задачу";
      } else {
        editButton.dataset.editTaskId = task.id;
        editButton.title = "Редактировать задачу";
      }
      tools.append(dragHandle, editButton);
      if (options.showDelete) {
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "task-delete-inline-button";
        deleteButton.textContent = "×";
        deleteButton.setAttribute("aria-label", `Удалить задачу «${task.title}»`);
        deleteButton.title = "Удалить задачу";
        if (task.isRecurring) {
          deleteButton.dataset.deleteRecurringSeriesId = task.seriesId;
          deleteButton.dataset.deleteRecurringDate = task.originalDate;
        } else {
          deleteButton.dataset.deleteTaskId = task.id;
        }
        tools.append(deleteButton);
      }
    }

    const meta = document.createElement("div");
    meta.className = "task-card-meta";
    if (options.showDate && task.date !== null) {
      const date = document.createElement("time");
      date.className = "task-date";
      date.dateTime = task.date;
      date.textContent = formatDateWithOptions(task.date, {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      meta.append(date);
    }
    if (task.hour !== null) {
      const time = document.createElement("time");
      time.className = "task-time";
      time.dateTime = `${String(task.hour).padStart(2, "0")}:00`;
      time.textContent = formatTaskHour(task.hour);
      meta.append(time);
    }
    const typeBadge = document.createElement("span");
    typeBadge.className = "task-badge task-badge--type";
    typeBadge.textContent = task.taskType === "personal" ? "Личная" : "Рабочая";
    const priorityBadge = document.createElement("span");
    priorityBadge.className = "task-badge task-badge--priority";
    priorityBadge.textContent =
      task.priority === "high"
        ? "Высокая срочность"
        : task.priority === "medium"
          ? "Средняя срочность"
          : "Без срочности";
    meta.append(typeBadge, priorityBadge);
    if (task.isRecurring) {
      const recurrenceBadge = document.createElement("span");
      recurrenceBadge.className = "task-badge task-badge--recurrence";
      recurrenceBadge.textContent = "↻ Повторяется";
      meta.append(recurrenceBadge);
    }

    card.append(checkbox, main, tools, meta);
    return card;
  }

  function renderTaskList(container, emptyElement, tasks, options = {}) {
    if (!container || !emptyElement) {
      return;
    }

    container.replaceChildren(...tasks.map((task) => createTaskCard(task, options)));
    container.hidden = false;
    container.classList.toggle("is-empty", tasks.length === 0);
    emptyElement.hidden = tasks.length > 0;
  }

  const ALL_TASK_GROUPS = Object.freeze([
    { key: "overdue", title: "Просроченные", description: "Дата раньше сегодняшней" },
    { key: "today", title: "Сегодня", description: "Задачи на текущий день" },
    { key: "current-week", title: "Текущая неделя", description: "Оставшиеся дни до воскресенья" },
    { key: "future", title: "Будущие", description: "После текущей недели" },
    { key: "undated", title: "Без даты", description: "Ещё не назначены в календарь" },
  ]);

  function getAllTasksRecurringRange() {
    const seriesDates = appState.recurrenceSeries.flatMap((series) => [
      series.startDate,
      ...(series.endMode === "onDate" ? [series.endDate] : []),
    ]);
    const exceptionDates = appState.recurrenceExceptions.flatMap((exception) => [
      exception.originalDate,
      exception.effectiveDate,
    ]);
    const ordinaryDates = appState.tasks.map((task) => task.date).filter(Boolean);
    const requestedEnd = addCalendarDays(allTasksUiState.weekStart, 6);
    const starts = [...seriesDates, ...exceptionDates].filter(isCalendarDate);
    const ends = [requestedEnd, ...seriesDates, ...exceptionDates, ...ordinaryDates].filter(isCalendarDate);
    return {
      start: starts.length > 0 ? starts.sort(compareCalendarDates)[0] : requestedEnd,
      end: ends.sort(compareCalendarDates).at(-1) ?? requestedEnd,
    };
  }

  function getAllActiveTasks() {
    const range = getAllTasksRecurringRange();
    const recurring = appState.recurrenceSeries.length > 0
      ? generateRecurringInstances(range.start, range.end, appState).filter(
          (task) => task.recurrenceState !== "completed",
        )
      : [];
    return [...appState.tasks, ...recurring];
  }

  function compareAllTasks(left, right) {
    const leftDate = left.date ?? "9999-12-31";
    const rightDate = right.date ?? "9999-12-31";
    const leftHour = left.hour === null ? 24 : left.hour;
    const rightHour = right.hour === null ? 24 : right.hour;
    return (
      leftDate.localeCompare(rightDate) ||
      leftHour - rightHour ||
      compareTaskOrder(left, right) ||
      String(left.createdAt).localeCompare(String(right.createdAt))
    );
  }

  function groupAllTasks(tasks, today = getMoscowDate()) {
    const currentWeekEnd = addCalendarDays(getWeekStart(today), 6);
    const groups = Object.fromEntries(ALL_TASK_GROUPS.map((group) => [group.key, []]));
    for (const task of tasks) {
      let key = "undated";
      if (task.date !== null) {
        if (task.date < today) key = "overdue";
        else if (task.date === today) key = "today";
        else if (task.date <= currentWeekEnd) key = "current-week";
        else key = "future";
      }
      groups[key].push(task);
    }
    for (const group of ALL_TASK_GROUPS) {
      groups[group.key].sort(compareAllTasks);
    }
    return groups;
  }

  function createAllTasksWeekDay(date, tasks) {
    const day = document.createElement("div");
    day.className = "all-tasks-week-day";
    day.dataset.dropZone = "compact-day";
    day.dataset.dropDate = date;
    if (date === getMoscowDate()) day.classList.add("is-today");
    if (getCalendarWeekday(date) >= 6) day.classList.add("is-weekend");
    const label = document.createElement("strong");
    label.textContent = capitalize(formatWeekdayShort(date));
    const dateLabel = document.createElement("span");
    dateLabel.textContent = formatCompactDate(date);
    const count = document.createElement("small");
    const taskCount = tasks.filter((task) => task.date === date).length;
    count.textContent = taskCount === 0 ? "Нет задач" : `${taskCount} ${pluralizeTasks(taskCount)}`;
    day.append(label, dateLabel, count);
    return day;
  }

  function createAllTasksGroup(group, tasks) {
    const section = document.createElement("section");
    section.className = `all-tasks-group all-tasks-group--${group.key}`;
    section.dataset.allTasksGroup = group.key;
    section.setAttribute("aria-labelledby", `all-tasks-group-${group.key}`);
    const heading = document.createElement("div");
    heading.className = "all-tasks-group-heading";
    const headingCopy = document.createElement("div");
    const title = document.createElement("h2");
    title.id = `all-tasks-group-${group.key}`;
    title.textContent = group.title;
    const description = document.createElement("p");
    description.textContent = group.description;
    headingCopy.append(title, description);
    const count = document.createElement("span");
    count.className = "count-badge";
    count.textContent = String(tasks.length);
    count.setAttribute("aria-label", `${tasks.length} ${pluralizeTasks(tasks.length)}`);
    heading.append(headingCopy, count);
    const list = document.createElement("div");
    list.className = "all-tasks-list";
    if (tasks.length === 0) {
      const empty = document.createElement("p");
      empty.className = "all-tasks-group-empty";
      empty.textContent = "В этой группе задач нет.";
      list.append(empty);
    } else {
      list.append(...tasks.map((task) => createTaskCard(task, { showDate: true, showDelete: true })));
    }
    section.append(heading, list);
    return section;
  }

  function renderAllTasks() {
    if (!allTasksGroups || !allTasksWeekStrip || !allTasksEmpty || !allTasksWeekRange) {
      return;
    }
    const tasks = getAllActiveTasks();
    const groups = groupAllTasks(tasks);
    allTasksWeekRange.textContent = formatWeekRange(allTasksUiState.weekStart);
    allTasksWeekStrip.replaceChildren(
      ...getWeekDates(allTasksUiState.weekStart).map((date) => createAllTasksWeekDay(date, tasks)),
    );
    allTasksGroups.replaceChildren(
      ...ALL_TASK_GROUPS.map((group) => createAllTasksGroup(group, groups[group.key])),
    );
    allTasksEmpty.hidden = tasks.length > 0;
    allTasksGroups.hidden = tasks.length === 0;
  }

  function navigateAllTasksWeek(offset) {
    if (!Number.isInteger(offset)) return;
    allTasksUiState.weekStart = addCalendarDays(allTasksUiState.weekStart, offset * 7);
    renderAllTasks();
  }

  function goToCurrentAllTasksWeek() {
    allTasksUiState.weekStart = getWeekStart(getMoscowDate());
    renderAllTasks();
  }

  function openAllTasksDeleteConfirmation(taskId, trigger = null) {
    const task = findOrdinaryTask(taskId);
    if (!task || !allTasksDeleteOverlay) return;
    pendingAllTasksDeleteId = task.id;
    allTasksDeleteTrigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
    allTasksDeleteMessage.textContent = `«${task.title.trim() || "Без названия"}»`;
    allTasksDeleteOverlay.hidden = false;
    allTasksDeleteCancelButton?.focus({ preventScroll: true });
  }

  function closeAllTasksDeleteConfirmation({ restoreFocus = true } = {}) {
    if (!allTasksDeleteOverlay || allTasksDeleteOverlay.hidden) return;
    allTasksDeleteOverlay.hidden = true;
    pendingAllTasksDeleteId = null;
    if (restoreFocus && allTasksDeleteTrigger instanceof HTMLElement && allTasksDeleteTrigger.isConnected) {
      allTasksDeleteTrigger.focus({ preventScroll: true });
    }
    allTasksDeleteTrigger = null;
  }

  function validateNoteDraft(draft) {
    const errors = {};
    if (!draft || typeof draft.title !== "string") {
      errors.title = "Название должно быть строкой";
    } else if (draft.title.length > TITLE_LIMIT) {
      errors.title = `Название не должно превышать ${TITLE_LIMIT} символов`;
    }
    if (!draft || typeof draft.body !== "string") {
      errors.body = "Текст должен быть строкой";
    } else if (draft.body.length > DESCRIPTION_LIMIT) {
      errors.body = `Текст не должен превышать ${DESCRIPTION_LIMIT} символов`;
    }
    if (draft?.titleMode !== undefined && !NOTE_TITLE_MODES.has(draft.titleMode)) {
      errors.titleMode = "Некорректный режим названия";
    }
    return { valid: Object.keys(errors).length === 0, errors };
  }

  function generateNoteTitle(body) {
    const generated = generateTaskTitle(body);
    return generated === "Новая задача" ? "Новая заметка" : generated;
  }

  function getNoteTitleMode(note) {
    if (NOTE_TITLE_MODES.has(note?.titleMode)) return note.titleMode;
    const title = typeof note?.title === "string" ? note.title.trim() : "";
    const body = typeof note?.body === "string" ? note.body : "";
    if (!title) return "auto";
    const generated = generateNoteTitle(body).trim();
    const normalizedTitle = title.toLocaleLowerCase("ru-RU");
    const normalizedGenerated = generated.toLocaleLowerCase("ru-RU");
    const looksLikeEarlyAutomaticTitle =
      normalizedGenerated.startsWith(`${normalizedTitle} `) && title.split(/\s+/u).length <= 3;
    return looksLikeEarlyAutomaticTitle ? "auto" : "manual";
  }

  function saveNoteRecord(noteId, draft, now = new Date().toISOString()) {
    const existing = appState.notes.find((note) => note.id === noteId);
    const preparedDraft = {
      title: typeof draft?.title === "string" ? draft.title : "",
      body: typeof draft?.body === "string" ? draft.body : "",
      titleMode: NOTE_TITLE_MODES.has(draft?.titleMode)
        ? draft.titleMode
        : existing
          ? getNoteTitleMode(existing)
          : typeof draft?.title === "string" && draft.title.trim()
            ? "manual"
            : "auto",
    };
    if (preparedDraft.titleMode === "auto" && preparedDraft.body.trim() !== "") {
      preparedDraft.title = generateNoteTitle(preparedDraft.body);
    }
    const validation = validateNoteDraft(preparedDraft);
    if (!validation.valid) {
      return { ok: false, reason: "validation", errors: validation.errors };
    }
    const isEmpty = preparedDraft.title.trim() === "" && preparedDraft.body.trim() === "";
    if (!existing && isEmpty) {
      return { ok: true, skipped: true, id: null };
    }
    if (existing && isEmpty) {
      return { ok: false, reason: "empty" };
    }

    const id = existing ? existing.id : noteId || createUniqueId("note");
    const result = updateState((state) => {
      const note = state.notes.find((item) => item.id === id);
      if (note) {
        note.title = preparedDraft.title;
        note.body = preparedDraft.body;
        note.titleMode = preparedDraft.titleMode;
        note.updatedAt = now;
      } else {
        state.notes.push({
          id,
          title: preparedDraft.title,
          body: preparedDraft.body,
          titleMode: preparedDraft.titleMode,
          createdAt: now,
          updatedAt: now,
        });
      }
    });
    return { ...result, id };
  }

  function deleteNote(noteId) {
    if (!appState.notes.some((note) => note.id === noteId)) {
      return { ok: false, reason: "not-found" };
    }
    expandedNoteIds.delete(noteId);
    return updateState((state) => {
      state.notes = state.notes.filter((note) => note.id !== noteId);
    });
  }

  function formatNoteTimestamp(timestamp) {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: TIME_ZONE,
    }).format(new Date(timestamp));
  }

  function createNoteCard(note, { draft = false } = {}) {
    const titleMode = NOTE_TITLE_MODES.has(note.titleMode) ? note.titleMode : getNoteTitleMode(note);
    const displayTitle = titleMode === "auto" && note.body.trim() ? generateNoteTitle(note.body) : note.title;
    const card = document.createElement("article");
    card.className = `note-card${draft ? " is-draft" : ""}`;
    card.dataset.noteId = draft ? "draft" : note.id;
    card.dataset.noteTitleMode = titleMode;

    if (!draft && !expandedNoteIds.has(note.id)) {
      card.classList.add("note-card--journal");
      const openButton = document.createElement("button");
      openButton.className = "note-journal-open";
      openButton.type = "button";
      openButton.dataset.noteExpand = note.id;
      openButton.setAttribute("aria-expanded", "false");
      openButton.setAttribute("aria-label", `Открыть заметку «${displayTitle.trim() || "Без названия"}»`);
      const content = document.createElement("span");
      content.className = "note-journal-content";
      const title = document.createElement("strong");
      title.className = "note-journal-title";
      title.textContent = displayTitle.trim() || "Без названия";
      const excerpt = document.createElement("span");
      excerpt.className = "note-journal-excerpt";
      excerpt.textContent = note.body.trim() || "Без текста";
      content.append(title, excerpt);
      const time = document.createElement("time");
      time.className = "note-card-time";
      time.dateTime = note.updatedAt;
      time.textContent = `Изменено ${formatNoteTimestamp(note.updatedAt)}`;
      openButton.append(content, time);
      const deleteButton = document.createElement("button");
      deleteButton.className = "note-delete-button";
      deleteButton.type = "button";
      deleteButton.dataset.noteDelete = note.id;
      deleteButton.textContent = "Удалить";
      deleteButton.setAttribute("aria-label", `Удалить заметку «${displayTitle.trim() || "Без названия"}»`);
      card.append(openButton, deleteButton);
      return card;
    }

    if (!draft) card.classList.add("is-expanded");

    const titleField = document.createElement("label");
    titleField.className = "note-card-field";
    const titleRow = document.createElement("span");
    titleRow.className = "note-card-label-row";
    const titleLabel = document.createElement("span");
    titleLabel.className = "note-card-label";
    titleLabel.textContent = "Название";
    const titleCount = document.createElement("span");
    titleCount.className = "character-count";
    titleCount.dataset.noteCount = "title";
    titleCount.textContent = `${displayTitle.length} / ${TITLE_LIMIT}`;
    titleRow.append(titleLabel, titleCount);
    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.maxLength = TITLE_LIMIT;
    titleInput.value = displayTitle;
    titleInput.placeholder = "Без названия";
    titleInput.dataset.noteField = "title";
    titleInput.setAttribute("aria-label", "Название заметки");
    titleField.append(titleRow, titleInput);

    const bodyField = document.createElement("label");
    bodyField.className = "note-card-field";
    const bodyRow = document.createElement("span");
    bodyRow.className = "note-card-label-row";
    const bodyLabel = document.createElement("span");
    bodyLabel.className = "note-card-label";
    bodyLabel.textContent = "Текст";
    const bodyCount = document.createElement("span");
    bodyCount.className = "character-count";
    bodyCount.dataset.noteCount = "body";
    bodyCount.textContent = `${note.body.length} / ${DESCRIPTION_LIMIT}`;
    bodyRow.append(bodyLabel, bodyCount);
    const bodyInput = document.createElement("textarea");
    bodyInput.maxLength = DESCRIPTION_LIMIT;
    bodyInput.rows = 7;
    bodyInput.value = note.body;
    bodyInput.placeholder = "Запишите мысль, идею или наблюдение…";
    bodyInput.dataset.noteField = "body";
    bodyInput.setAttribute("aria-label", `Текст заметки «${displayTitle.trim() || "Без названия"}»`);
    bodyField.append(bodyRow, bodyInput);

    const footer = document.createElement("footer");
    footer.className = "note-card-footer";
    const statusArea = document.createElement("div");
    const status = document.createElement("span");
    status.className = "note-save-status";
    status.dataset.noteSaveStatus = "";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.textContent = draft ? "Черновик" : "Сохранено";
    statusArea.append(status);
    const detail = document.createElement(draft ? "span" : "time");
    detail.className = draft ? "note-draft-label" : "note-card-time";
    detail.textContent = draft ? " · ещё не сохранено" : ` · Изменено ${formatNoteTimestamp(note.updatedAt)}`;
    if (!draft) detail.dateTime = note.updatedAt;
    statusArea.append(detail);
    const deleteButton = document.createElement("button");
    deleteButton.className = "note-delete-button";
    deleteButton.type = "button";
    deleteButton.dataset.noteDelete = draft ? "draft" : note.id;
    deleteButton.textContent = "Удалить";
    deleteButton.setAttribute("aria-label", `Удалить заметку «${displayTitle.trim() || "Без названия"}»`);
    const actions = document.createElement("div");
    actions.className = "note-card-actions";
    const saveButton = document.createElement("button");
    saveButton.className = "secondary-button note-save-button";
    saveButton.type = "button";
    saveButton.dataset.noteSave = draft ? "draft" : note.id;
    saveButton.textContent = "Сохранить";
    actions.append(saveButton, deleteButton);
    footer.append(statusArea, actions);
    card.append(titleField, bodyField, footer);
    return card;
  }

  function restoreNoteFocus() {
    if (!noteFocusRestore || activeView !== "notes") return;
    const { id, field, start, end } = noteFocusRestore;
    noteFocusRestore = null;
    const input = notesList?.querySelector(`[data-note-id="${CSS.escape(id)}"] [data-note-field="${field}"]`);
    if (!input) return;
    input.focus({ preventScroll: true });
    if (Number.isInteger(start) && typeof input.setSelectionRange === "function") {
      input.setSelectionRange(start, Number.isInteger(end) ? end : start);
    }
  }

  function renderNotes() {
    if (!notesList || !notesEmptyState || isDataBlocked) return;
    const sorted = [...appState.notes].sort((left, right) =>
      right.updatedAt.localeCompare(left.updatedAt) ||
      right.createdAt.localeCompare(left.createdAt) ||
      left.id.localeCompare(right.id),
    );
    const cards = sorted.map((note) => createNoteCard(note));
    if (noteDraft) cards.unshift(createNoteCard(noteDraft, { draft: true }));
    notesList.replaceChildren(...cards);
    notesList.hidden = cards.length === 0;
    notesEmptyState.hidden = cards.length > 0;
    restoreNoteFocus();
  }

  function setNoteStatus(card, state, text) {
    const status = card?.querySelector("[data-note-save-status]");
    if (!status) return;
    status.dataset.state = state;
    status.textContent = text;
  }

  function captureNoteFocus(card, targetId = card?.dataset.noteId) {
    const active = document.activeElement;
    if (!active || !card?.contains(active) || !active.dataset.noteField) return;
    noteFocusRestore = {
      id: targetId,
      field: active.dataset.noteField,
      start: active.selectionStart,
      end: active.selectionEnd,
    };
  }

  function saveNoteEditor(card, { collapse = false } = {}) {
    if (!card) return { ok: false, reason: "missing-editor" };
    const noteId = card.dataset.noteId;
    const draft = {
      title: card.querySelector('[data-note-field="title"]')?.value ?? "",
      body: card.querySelector('[data-note-field="body"]')?.value ?? "",
      titleMode: card.dataset.noteTitleMode,
    };
    if (noteId === "draft") {
      noteDraft = draft;
      if (draft.title.trim() === "" && draft.body.trim() === "") {
        card.dataset.dirty = "false";
        setNoteStatus(card, "draft", "Черновик");
        return { ok: true, skipped: true };
      }
      const newId = createUniqueId("note");
      if (collapse) {
        noteFocusRestore = null;
        expandedNoteIds.delete(newId);
      } else {
        expandedNoteIds.clear();
        expandedNoteIds.add(newId);
        captureNoteFocus(card, newId);
      }
      noteDraft = null;
      const result = saveNoteRecord(newId, draft);
      if (!result.ok) {
        noteDraft = draft;
        noteFocusRestore = null;
        setNoteStatus(card, "error", "Не удалось сохранить");
      }
      return result;
    }
    if (collapse) {
      noteFocusRestore = null;
      expandedNoteIds.delete(noteId);
    } else {
      expandedNoteIds.add(noteId);
      captureNoteFocus(card, noteId);
    }
    const result = saveNoteRecord(noteId, draft);
    if (!result.ok) {
      noteFocusRestore = null;
      setNoteStatus(card, "error", "Не удалось сохранить");
    }
    return result;
  }

  function scheduleNoteSave(card) {
    const key = card.dataset.noteId;
    clearTimeout(noteSaveTimers.get(key));
    setNoteStatus(card, "saving", "Сохранение…");
    card.dataset.dirty = "true";
    noteSaveTimers.set(key, window.setTimeout(() => {
      noteSaveTimers.delete(key);
      saveNoteEditor(card);
    }, NOTE_AUTOSAVE_DELAY));
  }

  function flushNoteEditors() {
    if (!notesList) return;
    const cards = [...notesList.querySelectorAll(".note-card")];
    for (const card of cards) {
      const key = card.dataset.noteId;
      clearTimeout(noteSaveTimers.get(key));
      noteSaveTimers.delete(key);
      if (card.dataset.dirty === "true") saveNoteEditor(card);
    }
    if (noteDraft && noteDraft.title.trim() === "" && noteDraft.body.trim() === "") noteDraft = null;
  }

  function startNoteDraft() {
    if (!noteDraft) noteDraft = { title: "", body: "", titleMode: "auto" };
    expandedNoteIds.clear();
    noteFocusRestore = { id: "draft", field: "title" };
    renderNotes();
  }

  function openNoteDeleteConfirmation(noteId, trigger) {
    if (!noteDeleteOverlay) return;
    const note = noteId === "draft" ? noteDraft : appState.notes.find((item) => item.id === noteId);
    if (!note) return;
    pendingNoteDeleteId = noteId;
    noteDeleteTrigger = trigger;
    noteDeleteMessage.textContent = `«${note.title.trim() || "Без названия"}»`;
    noteDeleteOverlay.hidden = false;
    document.body.classList.add("is-modal-open");
    noteDeleteCancelButton?.focus({ preventScroll: true });
  }

  function closeNoteDeleteConfirmation({ restoreFocus = true } = {}) {
    if (!noteDeleteOverlay || noteDeleteOverlay.hidden) return;
    noteDeleteOverlay.hidden = true;
    document.body.classList.remove("is-modal-open");
    if (restoreFocus && noteDeleteTrigger?.isConnected) noteDeleteTrigger.focus({ preventScroll: true });
    pendingNoteDeleteId = null;
    noteDeleteTrigger = null;
  }

  function renderArchive() {
    if (!archiveList || !archiveEmptyState) {
      return;
    }
    const items = [...appState.archive].sort((left, right) =>
      right.completedAt.localeCompare(left.completedAt),
    );
    const cards = items.map((item) => {
      const card = document.createElement("article");
      card.className = "archive-card";

      const heading = document.createElement("div");
      heading.className = "archive-card-heading";

      const title = document.createElement("h2");
      title.className = "archive-card-title";
      title.textContent = item.title.trim() || "Без названия";

      const actions = document.createElement("div");
      actions.className = "archive-card-actions";

      const restoreButton = document.createElement("button");
      restoreButton.type = "button";
      restoreButton.className = "secondary-button archive-restore-button";
      restoreButton.dataset.restoreArchivedTaskId = item.id;
      restoreButton.textContent = "Восстановить";
      restoreButton.setAttribute("aria-label", `Восстановить задачу «${item.title.trim() || "Без названия"}»`);

      const completed = document.createElement("time");
      completed.className = "archive-card-meta";
      completed.dateTime = item.completedAt;
      completed.textContent = `Выполнено ${new Intl.DateTimeFormat("ru-RU", {
        timeZone: TIME_ZONE,
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(item.completedAt))}`;

      const description = document.createElement("p");
      description.className = "archive-card-description";
      const normalizedDescription = item.description.trim().replace(/\s+/g, " ");
      description.textContent = normalizedDescription.length > 180
        ? `${normalizedDescription.slice(0, 177).trimEnd()}…`
        : normalizedDescription;
      description.title = item.description;

      const details = document.createElement("div");
      details.className = "archive-card-details";

      const originalPlace = document.createElement("span");
      originalPlace.textContent = item.originalDate === null
        ? "Исходное место: без даты"
        : `Исходное место: ${formatDateWithOptions(item.originalDate, {
            day: "numeric",
            month: "long",
            year: "numeric",
          })} · ${formatTaskHour(item.originalHour)}`;

      const type = document.createElement("span");
      type.textContent = item.taskType === "personal" ? "Личная" : "Рабочая";

      const priority = document.createElement("span");
      priority.textContent = item.priority === "high"
        ? "Высокая срочность"
        : item.priority === "medium"
          ? "Средняя срочность"
          : "Без срочности";

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "archive-delete-button";
      deleteButton.dataset.deleteArchivedTaskId = item.id;
      deleteButton.textContent = "Удалить";
      deleteButton.setAttribute("aria-label", `Удалить из архива задачу «${item.title.trim() || "Без названия"}»`);

      actions.append(restoreButton, deleteButton);
      heading.append(title, actions);
      details.append(originalPlace, type, priority);
      card.append(heading, description, details, completed);
      return card;
    });
    archiveList.replaceChildren(...cards);
    archiveList.hidden = items.length === 0;
    archiveEmptyState.hidden = items.length > 0;
  }

  function createSlotAddButton(hour) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "slot-add-button";
    button.textContent = "+";
    button.dataset.createTaskHour = String(hour);
    button.setAttribute("aria-label", `Добавить задачу на ${String(hour).padStart(2, "0")}:00`);
    button.title = `Добавить задачу на ${String(hour).padStart(2, "0")}:00`;
    return button;
  }

  function renderHourGrid() {
    if (!hourGrid) {
      return;
    }

    const tasks = getTasksForDate(calendarUiState.selectedDate);
    const selectedIsToday = calendarUiState.selectedDate === calendarUiState.today;
    const currentHour = getMoscowHour();
    const slots = [];

    for (let hour = 0; hour < 24; hour += 1) {
      const slot = document.createElement("section");
      slot.className = "hour-slot";
      slot.dataset.hour = String(hour);
      slot.setAttribute(
        "aria-label",
        `${String(hour).padStart(2, "0")}:00–${String(hour + 1).padStart(2, "0")}:00`,
      );
      if (selectedIsToday && hour === currentHour) {
        slot.classList.add("is-current-hour");
      }

      const label = document.createElement("time");
      label.className = "hour-label";
      label.dateTime = `${String(hour).padStart(2, "0")}:00`;
      label.textContent = `${String(hour).padStart(2, "0")}:00–${String(hour + 1).padStart(2, "0")}:00`;

      const content = document.createElement("div");
      content.className = "hour-content";
      content.dataset.dropZone = "hour";
      content.dataset.dropDate = calendarUiState.selectedDate;
      content.dataset.dropHour = String(hour);
      const hourTasks = tasks.filter((task) => task.hour === hour);
      for (const task of hourTasks) {
        content.append(createTaskCard(task));
      }
      content.append(createSlotAddButton(hour));

      slot.append(label, content);
      slots.push(slot);
    }

    hourGrid.replaceChildren(...slots);
  }

  function createWeekDay(date) {
    const tasks = getTasksForDate(date);
    const activeCount = tasks.filter((task) => task.recurrenceState !== "completed").length;
    const dayButton = document.createElement("button");
    dayButton.type = "button";
    dayButton.className = "week-day";
    dayButton.dataset.date = date;
    dayButton.dataset.dropZone = "compact-day";
    dayButton.dataset.dropDate = date;
    dayButton.setAttribute("aria-pressed", String(date === calendarUiState.selectedDate));
    dayButton.setAttribute("aria-label", `Открыть ${formatSelectedDate(date)}`);

    const weekday = getCalendarWeekday(date);
    if (weekday >= 6) {
      dayButton.classList.add("is-weekend");
    }
    if (date === calendarUiState.today) {
      dayButton.classList.add("is-today");
    }
    if (date === calendarUiState.selectedDate) {
      dayButton.classList.add("is-selected");
    }

    const heading = document.createElement("span");
    heading.className = "week-day-heading";
    const dateCopy = document.createElement("span");
    const dayName = document.createElement("span");
    dayName.className = "week-day-name";
    dayName.textContent = formatWeekdayShort(date);
    const dateLabel = document.createElement("span");
    dateLabel.className = "week-day-date";
    dateLabel.textContent = formatCompactDate(date);
    dateCopy.append(dayName, dateLabel);

    const count = document.createElement("span");
    count.className = "week-day-task-count";
    count.textContent = String(activeCount);
    count.title = `Активных задач: ${activeCount}`;
    heading.append(dateCopy, count);

    const taskList = document.createElement("span");
    taskList.className = "week-day-tasks";
    if (tasks.length === 0) {
      const empty = document.createElement("span");
      empty.className = "week-day-empty";
      empty.textContent = "Нет задач";
      taskList.append(empty);
    } else {
      for (const task of tasks.slice(0, 3)) {
        const item = document.createElement("span");
        item.className = "week-day-task";
        if (task.isRecurring) {
          item.classList.add("week-day-task--recurring");
        }
        if (task.recurrenceState === "completed") {
          item.classList.add("is-completed");
        }
        if (!task.isHistory && task.recurrenceState !== "completed") {
          item.draggable = true;
          item.dataset.dragTaskId = task.id;
          item.setAttribute("aria-label", `Перетащить задачу «${task.title}»`);
        }
        const time = document.createElement("time");
        time.textContent = `${formatTaskHour(task.hour)} · `;
        const title = document.createTextNode(`${task.isRecurring ? "↻ " : ""}${task.title.trim() || "Без названия"}`);
        item.append(time, title);
        taskList.append(item);
      }
      if (tasks.length > 3) {
        const more = document.createElement("span");
        more.className = "week-day-more";
        more.textContent = `Ещё ${tasks.length - 3}`;
        taskList.append(more);
      }
    }

    dayButton.append(heading, taskList);
    return dayButton;
  }

  function applyUndatedPanelState() {
    if (!plannerLayout || !undatedToggle) {
      return;
    }

    plannerLayout.classList.toggle("is-undated-collapsed", calendarUiState.undatedCollapsed);
    undatedToggle.setAttribute("aria-expanded", String(!calendarUiState.undatedCollapsed));
    const action = calendarUiState.undatedCollapsed ? "Развернуть" : "Свернуть";
    undatedToggle.setAttribute("aria-label", `${action} панель «Без даты»`);
    undatedToggle.title = `${action} панель «Без даты»`;
    undatedToggle.firstElementChild.textContent = calendarUiState.undatedCollapsed ? "+" : "−";
  }

  function scheduleTimelineScroll(mode) {
    if (!dayTimelineScroll) {
      return;
    }

    const schedule = window.requestAnimationFrame ?? ((callback) => callback());
    schedule(() => {
      if (mode === "preserve") {
        dayTimelineScroll.scrollTop = calendarUiState.dayScrollTop;
        return;
      }

      const targetHour = calendarUiState.selectedDate === calendarUiState.today ? 9 : 8;
      const targetSlot = hourGrid?.querySelector(`[data-hour="${targetHour}"]`);
      if (!targetSlot) {
        return;
      }
      const delta =
        targetSlot.getBoundingClientRect().top - dayTimelineScroll.getBoundingClientRect().top;
      dayTimelineScroll.scrollTop += delta;
      calendarUiState.dayScrollTop = dayTimelineScroll.scrollTop;
    });
  }

  function renderPlanner({ scrollMode = "preserve" } = {}) {
    if (!plannerLayout || isDataBlocked) {
      return;
    }

    const selectedIsToday = calendarUiState.selectedDate === calendarUiState.today;
    const currentWeekStart = getWeekStart(calendarUiState.today);
    const selectedDateLabel = formatSelectedDate(calendarUiState.selectedDate);
    const weekRange = formatWeekRange(calendarUiState.weekStart);

    plannerTitle.textContent = selectedIsToday ? "Сегодня" : selectedDateLabel;
    selectedDayCaption.textContent = `${selectedDateLabel} · Московское время`;
    dayCardKicker.textContent = selectedIsToday ? "Сегодня" : "Выбранный день";
    dayCardTitle.textContent = selectedDateLabel;
    weekLabelButton.textContent = weekRange;
    weekOverviewRange.textContent = weekRange;

    if (calendarUiState.weekStart === currentWeekStart) {
      weekStatus.textContent = "Текущая неделя";
    } else if (calendarUiState.weekStart < currentWeekStart) {
      weekStatus.textContent = "Прошлая неделя";
    } else {
      weekStatus.textContent = "Будущая неделя";
    }

    const undatedTasks = sortCalendarTasks(appState.tasks.filter((task) => task.date === null));
    undatedPanelContent.dataset.dropZone = "undated";
    undatedPanelContent.dataset.dropDate = "";
    undatedPanelContent.dataset.dropHour = "";
    undatedCount.textContent = String(undatedTasks.length);
    renderTaskList(undatedTaskList, undatedEmpty, undatedTasks, { showHour: false });

    const selectedTasks = getTasksForDate(calendarUiState.selectedDate);
    if (selectedDayEmpty) selectedDayEmpty.hidden = selectedTasks.length > 0;
    const untimedTasks = selectedTasks.filter((task) => task.hour === null);
    untimedZone.dataset.dropZone = "untimed";
    untimedZone.dataset.dropDate = calendarUiState.selectedDate;
    untimedZone.dataset.dropHour = "";
    renderTaskList(untimedTaskList, untimedEmpty, untimedTasks);
    renderHourGrid();

    const weekDates = getWeekDates(calendarUiState.weekStart);
    const weekHasTasks = weekDates.some((date) => getTasksForDate(date).length > 0);
    if (weekEmpty) weekEmpty.hidden = weekHasTasks;
    weekDays.replaceChildren(...weekDates.map((date) => createWeekDay(date)));
    renderFirstRunHints();
    applyUndatedPanelState();
    scheduleTimelineScroll(scrollMode);
  }

  function selectCalendarDate(date) {
    if (!isCalendarDate(date)) {
      throw new TypeError("Для выбора дня нужна дата YYYY-MM-DD");
    }
    calendarUiState.selectedDate = date;
    calendarUiState.weekStart = getWeekStart(date);
    renderPlanner({ scrollMode: "target" });
  }

  function navigateCalendarWeek(offset) {
    if (!Number.isInteger(offset)) {
      throw new TypeError("Смещение недели должно быть целым числом");
    }
    const nextWeekStart = addCalendarDays(calendarUiState.weekStart, offset * 7);
    const nextWeekEnd = addCalendarDays(nextWeekStart, 6);
    calendarUiState.weekStart = nextWeekStart;
    if (
      compareCalendarDates(calendarUiState.selectedDate, nextWeekStart) < 0 ||
      compareCalendarDates(calendarUiState.selectedDate, nextWeekEnd) > 0
    ) {
      calendarUiState.selectedDate = nextWeekStart;
    }
    renderPlanner({ scrollMode: "target" });
  }

  function goToCurrentWeek() {
    calendarUiState.today = getMoscowDate();
    calendarUiState.weekStart = getWeekStart(calendarUiState.today);
    calendarUiState.selectedDate = calendarUiState.today;
    renderPlanner({ scrollMode: "target" });
  }

  function setUndatedPanelCollapsed(collapsed) {
    calendarUiState.undatedCollapsed = Boolean(collapsed);
    applyUndatedPanelState();
  }

  function getCalendarUiState() {
    return cloneValue(calendarUiState);
  }

  function clearDropFeedback() {
    activeDropTarget?.classList.remove("is-drag-over");
    activeInsertionCard?.classList.remove("is-drop-before");
    activeDropTarget = null;
    activeInsertionCard = null;
  }

  function clearWeekDragHover() {
    if (weekHoverTimer !== null) {
      window.clearTimeout(weekHoverTimer);
      weekHoverTimer = null;
    }
    weekHoverButton?.classList.remove("is-week-drag-hover");
    weekHoverButton = null;
  }

  function finishTaskDrag() {
    clearDropFeedback();
    clearWeekDragHover();
    draggedCard?.classList.remove("is-dragging");
    document.body.classList.remove("is-task-dragging");
    draggedTaskId = null;
    draggedCard = null;
    pointerDragCandidate = null;
  }

  function getDropDestination(dropTarget) {
    const zone = dropTarget?.dataset.dropZone;
    if (zone === "undated") {
      return { date: null, hour: null };
    }
    if (zone === "hour") {
      return {
        date: dropTarget.dataset.dropDate,
        hour: Number(dropTarget.dataset.dropHour),
      };
    }
    if (zone === "untimed" || zone === "compact-day") {
      return { date: dropTarget.dataset.dropDate, hour: null };
    }
    return null;
  }

  function getInsertionCard(dropTarget, clientY) {
    if (dropTarget?.dataset.dropZone === "compact-day") {
      return null;
    }
    const cards = [...dropTarget.querySelectorAll(".task-card")].filter(
      (card) => card.dataset.taskId !== draggedTaskId,
    );
    return (
      cards.find((card) => {
        const bounds = card.getBoundingClientRect();
        return clientY < bounds.top + bounds.height / 2;
      }) ?? null
    );
  }

  function updateDropFeedback(dropTarget, insertionCard) {
    if (activeDropTarget !== dropTarget) {
      activeDropTarget?.classList.remove("is-drag-over");
      activeDropTarget = dropTarget;
      activeDropTarget?.classList.add("is-drag-over");
    }
    if (activeInsertionCard !== insertionCard) {
      activeInsertionCard?.classList.remove("is-drop-before");
      activeInsertionCard = insertionCard;
      activeInsertionCard?.classList.add("is-drop-before");
    }
  }

  function scheduleWeekDragNavigation(button) {
    if (weekHoverButton === button && weekHoverTimer !== null) {
      return;
    }
    clearWeekDragHover();
    weekHoverButton = button;
    weekHoverButton.classList.add("is-week-drag-hover");
    const offset = button.dataset.weekAction === "previous" ? -1 : 1;
    weekHoverTimer = window.setTimeout(() => {
      weekHoverTimer = null;
      navigateCalendarWeek(offset);
    }, WEEK_DRAG_HOVER_DELAY);
  }

  function canDragTaskId(taskId) {
    if (findOrdinaryTask(taskId)) return true;
    const ref = parseRecurringInstanceId(taskId);
    const instance = ref ? findRecurringInstance(ref.seriesId, ref.originalDate) : null;
    return Boolean(instance && !instance.isHistory && instance.recurrenceState !== "completed");
  }

  function moveDraggedTask(taskId, destination) {
    return parseRecurringInstanceId(taskId)
      ? moveRecurringInstance(taskId, destination)
      : moveOrdinaryTask(taskId, destination);
  }

  function handleTaskDragStart(event) {
    const source = event.target.closest("[data-drag-task-id]");
    const taskId = source?.dataset.dragTaskId;
    if (!taskId || !canDragTaskId(taskId)) {
      return;
    }
    draggedTaskId = taskId;
    draggedCard = source.closest(".task-card, .week-day-task");
    draggedCard?.classList.add("is-dragging");
    document.body.classList.add("is-task-dragging");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", taskId);
  }

  function beginTaskDrag(taskId, source) {
    if (!taskId || !canDragTaskId(taskId)) {
      return false;
    }
    draggedTaskId = taskId;
    draggedCard = source.closest(".task-card, .week-day-task");
    draggedCard?.classList.add("is-dragging");
    document.body.classList.add("is-task-dragging");
    return true;
  }

  function updateTaskDragPosition(target, clientY) {
    const weekButton = target?.closest?.(
      '[data-week-action="previous"], [data-week-action="next"]',
    );
    if (weekButton) {
      clearDropFeedback();
      scheduleWeekDragNavigation(weekButton);
      return;
    }

    clearWeekDragHover();
    const dropTarget = target?.closest?.("[data-drop-zone]");
    const destination = getDropDestination(dropTarget);
    if (!dropTarget || !destination) {
      clearDropFeedback();
      return;
    }
    updateDropFeedback(dropTarget, getInsertionCard(dropTarget, clientY));
  }

  function dropTaskAt(target, clientY) {
    const dropTarget = target?.closest?.("[data-drop-zone]");
    const destination = getDropDestination(dropTarget);
    if (!draggedTaskId || !dropTarget || !destination) {
      finishTaskDrag();
      return false;
    }
    const insertionCard = getInsertionCard(dropTarget, clientY);
    const isRecurringMove = Boolean(parseRecurringInstanceId(draggedTaskId));
    if (isRecurringMove && destination.date === null) {
      showToast("Повторяющийся экземпляр нельзя поместить в «Без даты».");
      finishTaskDrag();
      return false;
    }
    const result = moveDraggedTask(draggedTaskId, {
      ...destination,
      beforeTaskId: insertionCard?.dataset.taskId ?? null,
    });
    if (result.ok) {
      showToast(isRecurringMove ? "Перемещён только этот экземпляр" : "Задача перемещена");
    } else {
      showToast("Не удалось переместить задачу. Она осталась на прежнем месте.");
    }
    finishTaskDrag();
    return result.ok;
  }

  function handleTaskPointerDown(event) {
    if (event.button !== 0) {
      return;
    }
    const source = event.target.closest("[data-drag-task-id]");
    if (!source || !canDragTaskId(source.dataset.dragTaskId)) {
      return;
    }
    pointerDragCandidate = {
      taskId: source.dataset.dragTaskId,
      source,
      startX: event.clientX,
      startY: event.clientY,
      started: false,
    };
  }

  function handleTaskPointerMove(event) {
    if (!pointerDragCandidate) {
      return;
    }
    if (!pointerDragCandidate.started) {
      const distance = Math.hypot(
        event.clientX - pointerDragCandidate.startX,
        event.clientY - pointerDragCandidate.startY,
      );
      if (distance < 5) {
        return;
      }
      pointerDragCandidate.started = beginTaskDrag(
        pointerDragCandidate.taskId,
        pointerDragCandidate.source,
      );
      if (!pointerDragCandidate.started) {
        pointerDragCandidate = null;
        return;
      }
    }
    event.preventDefault();
    updateTaskDragPosition(document.elementFromPoint(event.clientX, event.clientY), event.clientY);
  }

  function handleTaskPointerUp(event) {
    if (!pointerDragCandidate) {
      return;
    }
    const wasStarted = pointerDragCandidate.started;
    if (wasStarted) {
      event.preventDefault();
      suppressDragClickUntil = performance.now() + 350;
      dropTaskAt(document.elementFromPoint(event.clientX, event.clientY), event.clientY);
    } else {
      pointerDragCandidate = null;
    }
  }

  function handleTaskDragOver(event) {
    if (!draggedTaskId) {
      return;
    }

    const weekButton = event.target.closest(
      '[data-week-action="previous"], [data-week-action="next"]',
    );
    if (weekButton) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      clearDropFeedback();
      scheduleWeekDragNavigation(weekButton);
      return;
    }

    clearWeekDragHover();
    const dropTarget = event.target.closest("[data-drop-zone]");
    const destination = getDropDestination(dropTarget);
    if (!dropTarget || !destination) {
      clearDropFeedback();
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    updateDropFeedback(dropTarget, getInsertionCard(dropTarget, event.clientY));
  }

  function handleTaskDrop(event) {
    if (!draggedTaskId) {
      return;
    }
    const dropTarget = event.target.closest("[data-drop-zone]");
    const destination = getDropDestination(dropTarget);
    if (!dropTarget || !destination) {
      return;
    }
    event.preventDefault();
    const insertionCard = getInsertionCard(dropTarget, event.clientY);
    const isRecurringMove = Boolean(parseRecurringInstanceId(draggedTaskId));
    if (isRecurringMove && destination.date === null) {
      showToast("Повторяющийся экземпляр нельзя поместить в «Без даты».");
      finishTaskDrag();
      return;
    }
    const result = moveDraggedTask(draggedTaskId, {
      ...destination,
      beforeTaskId: insertionCard?.dataset.taskId ?? null,
    });
    if (result.ok) {
      showToast(isRecurringMove ? "Перемещён только этот экземпляр" : "Задача перемещена");
    } else {
      showToast("Не удалось переместить задачу. Она осталась на прежнем месте.");
    }
    finishTaskDrag();
  }

  for (const hourInput of [taskHourInput, taskEditHourInput, archiveRestoreHourInput]) {
    if (!hourInput) {
      continue;
    }
    const options = document.createDocumentFragment();
    for (let hour = 0; hour < 24; hour += 1) {
      const option = document.createElement("option");
      option.value = String(hour);
      option.textContent = `${String(hour).padStart(2, "0")}:00`;
      options.append(option);
    }
    hourInput.append(options);
  }

  createTaskButton?.addEventListener("click", () => {
    openTaskCreateDialog({ date: calendarUiState.selectedDate, hour: null, trigger: createTaskButton });
  });

  addUntimedTaskButton?.addEventListener("click", () => {
    openTaskCreateDialog({
      date: calendarUiState.selectedDate,
      hour: null,
      trigger: addUntimedTaskButton,
    });
  });

  addUndatedTaskButton?.addEventListener("click", () => {
    openTaskCreateDialog({ date: null, hour: null, trigger: addUndatedTaskButton });
  });

  hourGrid?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-create-task-hour]");
    if (!button) {
      return;
    }
    openTaskCreateDialog({
      date: calendarUiState.selectedDate,
      hour: Number(button.dataset.createTaskHour),
      trigger: button,
    });
  });

  taskDateInput?.addEventListener("change", () => {
    setTaskHourAvailability();
    updateRecurrenceControls();
  });
  taskRecurrenceInput?.addEventListener("change", () => {
    for (const input of taskCreateForm?.querySelectorAll('[name="weekday"]') ?? []) {
      input.checked = false;
    }
    updateRecurrenceControls();
  });
  taskRecurrenceEndModeInput?.addEventListener("change", updateRecurrenceControls);
  taskCreateForm?.querySelector(".weekday-options")?.addEventListener("change", () => {
    taskWeekdaysFieldset?.removeAttribute("aria-invalid");
    if (taskWeekdaysError) {
      taskWeekdaysError.hidden = true;
    }
  });
  taskDescriptionInput?.addEventListener("input", () => {
    updateDescriptionCount();
    if (taskDescriptionInput.getAttribute("aria-invalid") === "true") {
      taskDescriptionInput.removeAttribute("aria-invalid");
      taskDescriptionError.hidden = true;
    }
  });

  taskCreateCloseButton?.addEventListener("click", () => closeTaskCreateDialog());
  taskCreateCancelButton?.addEventListener("click", () => closeTaskCreateDialog());
  taskCreateOverlay?.addEventListener("click", (event) => {
    if (event.target === taskCreateOverlay) {
      closeTaskCreateDialog();
    }
  });

  taskCreateForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const draft = getTaskDraftFromForm();
    const validation = validateRecurrenceDraft(draft);
    if (!validation.valid) {
      showTaskFormErrors(validation.errors);
      return;
    }

    clearTaskFormErrors();
    const result = validation.value.recurrence === "none"
      ? createOrdinaryTask(validation.value)
      : createRecurrenceSeries(validation.value);
    if (!result.ok) {
      if (result.reason === "validation") {
        showTaskFormErrors(result.errors);
      } else if (taskSubmitError) {
        taskSubmitError.textContent = "Не удалось сохранить задачу. Введённые данные оставлены в форме.";
        taskSubmitError.hidden = false;
      }
      return;
    }

    closeTaskCreateDialog({ restoreFocus: true });
    if (result.task) {
      revealCreatedTask(result.task);
    } else if (result.series) {
      revealCreatedTask({ date: result.series.startDate, hour: result.series.hour });
    }
    showToast("Задача создана");
  });

  taskCreateForm?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.ctrlKey) {
      event.preventDefault();
      taskCreateForm.requestSubmit();
    }
  });

  taskCreateDialog?.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") {
      return;
    }
    const focusable = [...taskCreateDialog.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])',
    )].filter((element) => !element.hidden);
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  plannerLayout?.addEventListener("click", (event) => {
    const recurringEditButton = event.target.closest("[data-edit-recurring-series-id]");
    if (recurringEditButton) {
      event.stopPropagation();
      openRecurringEditDialog(
        recurringEditButton.dataset.editRecurringSeriesId,
        recurringEditButton.dataset.editRecurringDate,
        recurringEditButton,
      );
      return;
    }
    const editButton = event.target.closest("[data-edit-task-id]");
    if (editButton) {
      event.stopPropagation();
      openTaskEditDialog(editButton.dataset.editTaskId, editButton);
    }
  });
  plannerLayout?.addEventListener("change", (event) => {
    const ordinaryCheckbox = event.target.closest("[data-complete-task-id]");
    if (ordinaryCheckbox) {
      const taskId = ordinaryCheckbox.dataset.completeTaskId;
      const result = completeOrdinaryTask(taskId);
      if (!result.ok) {
        ordinaryCheckbox.checked = false;
        showToast("Не удалось завершить задачу");
        return;
      }
      showToast("Задача выполнена", {
        actionLabel: "Отменить",
        duration: 5000,
        onAction: () => {
          const undoResult = undoOrdinaryTaskCompletion(taskId);
          showToast(undoResult.ok ? "Задача восстановлена" : "Не удалось восстановить задачу");
        },
      });
      return;
    }
    const checkbox = event.target.closest("[data-toggle-recurring-series-id]");
    if (!checkbox) return;
    const result = toggleRecurringCompletion(
      checkbox.dataset.toggleRecurringSeriesId,
      checkbox.dataset.toggleRecurringDate,
    );
    showToast(result.ok ? (result.completed ? "Экземпляр выполнен" : "Экземпляр снова активен") : "Не удалось изменить экземпляр");
  });

  allTasksGroups?.addEventListener("click", (event) => {
    const recurringEditButton = event.target.closest("[data-edit-recurring-series-id]");
    if (recurringEditButton) {
      openRecurringEditDialog(
        recurringEditButton.dataset.editRecurringSeriesId,
        recurringEditButton.dataset.editRecurringDate,
        recurringEditButton,
      );
      return;
    }
    const editButton = event.target.closest("[data-edit-task-id]");
    if (editButton) {
      openTaskEditDialog(editButton.dataset.editTaskId, editButton);
      return;
    }
    const recurringDeleteButton = event.target.closest("[data-delete-recurring-series-id]");
    if (recurringDeleteButton) {
      openRecurringDeleteScope(
        recurringDeleteButton.dataset.deleteRecurringSeriesId,
        recurringDeleteButton.dataset.deleteRecurringDate,
        recurringDeleteButton,
      );
      return;
    }
    const deleteButton = event.target.closest("[data-delete-task-id]");
    if (deleteButton) {
      openAllTasksDeleteConfirmation(deleteButton.dataset.deleteTaskId, deleteButton);
    }
  });

  allTasksGroups?.addEventListener("change", (event) => {
    const ordinaryCheckbox = event.target.closest("[data-complete-task-id]");
    if (ordinaryCheckbox) {
      const taskId = ordinaryCheckbox.dataset.completeTaskId;
      const result = completeOrdinaryTask(taskId);
      if (!result.ok) {
        ordinaryCheckbox.checked = false;
        showToast("Не удалось завершить задачу");
        return;
      }
      showToast("Задача выполнена", {
        actionLabel: "Отменить",
        duration: 5000,
        onAction: () => {
          const undoResult = undoOrdinaryTaskCompletion(taskId);
          showToast(undoResult.ok ? "Задача восстановлена" : "Не удалось восстановить задачу");
        },
      });
      return;
    }
    const recurringCheckbox = event.target.closest("[data-toggle-recurring-series-id]");
    if (!recurringCheckbox) return;
    const result = toggleRecurringCompletion(
      recurringCheckbox.dataset.toggleRecurringSeriesId,
      recurringCheckbox.dataset.toggleRecurringDate,
    );
    showToast(result.ok ? "Экземпляр выполнен" : "Не удалось изменить экземпляр");
  });

  allTasksWeekPreviousButton?.addEventListener("click", () => navigateAllTasksWeek(-1));
  allTasksWeekCurrentButton?.addEventListener("click", goToCurrentAllTasksWeek);
  allTasksWeekNextButton?.addEventListener("click", () => navigateAllTasksWeek(1));

  allTasksDeleteCancelButton?.addEventListener("click", () => closeAllTasksDeleteConfirmation());
  allTasksDeleteOverlay?.addEventListener("click", (event) => {
    if (event.target === allTasksDeleteOverlay) closeAllTasksDeleteConfirmation();
  });
  allTasksDeleteConfirmButton?.addEventListener("click", () => {
    if (!pendingAllTasksDeleteId) return;
    const result = deleteOrdinaryTask(pendingAllTasksDeleteId);
    closeAllTasksDeleteConfirmation({ restoreFocus: false });
    showToast(result.ok ? "Задача удалена" : "Не удалось удалить задачу");
  });

  createNoteButton?.addEventListener("click", startNoteDraft);

  notesList?.addEventListener("input", (event) => {
    const field = event.target.closest("[data-note-field]");
    const card = field?.closest("[data-note-id]");
    if (!field || !card) return;
    const fieldName = field.dataset.noteField;
    const count = card.querySelector(`[data-note-count="${fieldName}"]`);
    if (count) {
      const limit = fieldName === "title" ? TITLE_LIMIT : DESCRIPTION_LIMIT;
      count.textContent = `${field.value.length} / ${limit}`;
    }
    if (fieldName === "title") {
      card.dataset.noteTitleMode = field.value.trim() === "" ? "auto" : "manual";
    }
    if (card.dataset.noteId === "draft" && noteDraft) {
      noteDraft[fieldName] = field.value;
      noteDraft.titleMode = card.dataset.noteTitleMode;
    }
    scheduleNoteSave(card);
  });

  notesList?.addEventListener("click", (event) => {
    const openButton = event.target.closest("[data-note-expand]");
    if (openButton) {
      expandedNoteIds.clear();
      expandedNoteIds.add(openButton.dataset.noteExpand);
      noteFocusRestore = { id: openButton.dataset.noteExpand, field: "title" };
      renderNotes();
      return;
    }
    const saveButton = event.target.closest("[data-note-save]");
    if (saveButton) {
      const card = saveButton.closest("[data-note-id]");
      const key = card?.dataset.noteId;
      clearTimeout(noteSaveTimers.get(key));
      noteSaveTimers.delete(key);
      const result = saveNoteEditor(card, { collapse: true });
      if (result?.skipped) setNoteStatus(card, "draft", "Пустой черновик");
      if (result?.reason === "empty") setNoteStatus(card, "error", "Заполните заметку");
      return;
    }
    const button = event.target.closest("[data-note-delete]");
    if (button) openNoteDeleteConfirmation(button.dataset.noteDelete, button);
  });

  noteDeleteCancelButton?.addEventListener("click", () => closeNoteDeleteConfirmation());
  noteDeleteOverlay?.addEventListener("click", (event) => {
    if (event.target === noteDeleteOverlay) closeNoteDeleteConfirmation();
  });
  noteDeleteConfirmButton?.addEventListener("click", () => {
    const noteId = pendingNoteDeleteId;
    if (!noteId) return;
    clearTimeout(noteSaveTimers.get(noteId));
    noteSaveTimers.delete(noteId);
    if (noteId === "draft") {
      noteDraft = null;
      closeNoteDeleteConfirmation({ restoreFocus: false });
      renderNotes();
      createNoteButton?.focus({ preventScroll: true });
      return;
    }
    const result = deleteNote(noteId);
    if (result.ok) {
      closeNoteDeleteConfirmation({ restoreFocus: false });
      createNoteButton?.focus({ preventScroll: true });
    }
  });

  archiveList?.addEventListener("click", (event) => {
    const restoreButton = event.target.closest("[data-restore-archived-task-id]");
    if (restoreButton) {
      openArchiveRestoreDialog(restoreButton.dataset.restoreArchivedTaskId, restoreButton);
      return;
    }
    const button = event.target.closest("[data-delete-archived-task-id]");
    if (!button) {
      return;
    }
    openArchiveDeleteConfirmation(button.dataset.deleteArchivedTaskId, button);
  });

  archiveDeleteCancelButton?.addEventListener("click", () => closeArchiveDeleteConfirmation());
  archiveDeleteOverlay?.addEventListener("click", (event) => {
    if (event.target === archiveDeleteOverlay) {
      closeArchiveDeleteConfirmation();
    }
  });
  archiveDeleteConfirmButton?.addEventListener("click", () => {
    if (!pendingArchiveDeleteId) {
      return;
    }
    const result = deleteArchivedTask(pendingArchiveDeleteId);
    closeArchiveDeleteConfirmation({ restoreFocus: false });
    showToast(result.ok ? "Задача удалена из архива" : "Не удалось удалить задачу");
  });

  archiveRestoreForm?.addEventListener("change", (event) => {
    if (event.target.matches('[name="restoreDestination"]')) {
      clearArchiveRestoreErrors();
      updateArchiveRestoreControls();
      if (!archiveRestoreDateInput?.disabled) {
        archiveRestoreDateInput.focus({ preventScroll: true });
      }
    }
  });
  archiveRestoreDateInput?.addEventListener("input", () => {
    archiveRestoreDateInput.removeAttribute("aria-invalid");
    if (archiveRestoreDateError) {
      archiveRestoreDateError.textContent = "";
      archiveRestoreDateError.hidden = true;
    }
  });
  archiveRestoreForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!pendingArchiveRestoreId) {
      return;
    }
    const destination = getArchiveRestoreDestination();
    if (!destination.valid) {
      showArchiveRestoreErrors(destination.errors);
      return;
    }
    const result = restoreArchivedTask(pendingArchiveRestoreId, destination.value);
    if (!result.ok) {
      if (archiveRestoreSubmitError) {
        archiveRestoreSubmitError.textContent = "Не удалось восстановить задачу. Попробуйте ещё раз.";
        archiveRestoreSubmitError.hidden = false;
      }
      return;
    }
    closeArchiveRestoreDialog({ restoreFocus: false });
    showToast("Задача восстановлена");
  });
  archiveRestoreCloseButton?.addEventListener("click", () => closeArchiveRestoreDialog());
  archiveRestoreCancelButton?.addEventListener("click", () => closeArchiveRestoreDialog());
  archiveRestoreOverlay?.addEventListener("click", (event) => {
    if (event.target === archiveRestoreOverlay) {
      closeArchiveRestoreDialog();
    }
  });
  archiveRestoreDialog?.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") {
      return;
    }
    const focusable = [...archiveRestoreDialog.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])',
    )].filter((element) => !element.hidden);
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  document.addEventListener("dragstart", handleTaskDragStart);
  document.addEventListener("dragover", handleTaskDragOver);
  document.addEventListener("drop", handleTaskDrop);
  document.addEventListener("dragend", finishTaskDrag);
  document.addEventListener("pointerdown", handleTaskPointerDown);
  document.addEventListener("pointermove", handleTaskPointerMove, { passive: false });
  document.addEventListener("pointerup", handleTaskPointerUp);
  document.addEventListener(
    "click",
    (event) => {
      if (performance.now() < suppressDragClickUntil) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true,
  );

  taskEditNameInput?.addEventListener("input", () => {
    updateEditCharacterCounts();
    scheduleTaskEditSave();
  });
  taskEditDescriptionInput?.addEventListener("input", () => {
    updateEditCharacterCounts();
    scheduleTaskEditSave();
  });
  taskEditDateInput?.addEventListener("change", () => {
    setEditHourAvailability();
    updateEditRecurrenceControls();
    scheduleTaskEditSave();
  });
  taskEditHourInput?.addEventListener("change", scheduleTaskEditSave);
  taskEditPriorityInput?.addEventListener("change", scheduleTaskEditSave);
  for (const typeInput of taskEditForm?.querySelectorAll('[name="editTaskType"]') ?? []) {
    typeInput.addEventListener("change", scheduleTaskEditSave);
  }
  taskEditRecurrenceInput?.addEventListener("change", () => {
    if (!editingRecurringRef) {
      for (const input of taskEditForm.querySelectorAll('[name="editWeekday"]')) input.checked = false;
    }
    updateEditRecurrenceControls();
    scheduleTaskEditSave();
  });
  taskEditRecurrenceEndModeInput?.addEventListener("change", () => {
    updateEditRecurrenceControls();
    scheduleTaskEditSave();
  });
  taskEditRecurrenceEndDateInput?.addEventListener("change", scheduleTaskEditSave);
  for (const input of taskEditForm?.querySelectorAll('[name="editWeekday"]') ?? []) {
    input.addEventListener("change", scheduleTaskEditSave);
  }

  taskEditForm?.addEventListener("submit", (event) => event.preventDefault());
  taskEditCloseButton?.addEventListener("click", () => closeTaskEditDialog());
  taskEditDoneButton?.addEventListener("click", () => closeTaskEditDialog());
  taskEditOverlay?.addEventListener("click", (event) => {
    if (event.target === taskEditOverlay) {
      closeTaskEditDialog();
    }
  });
  taskWeekEarlierButton?.addEventListener("click", () => shiftEditedTaskWeek(-1));
  taskWeekLaterButton?.addEventListener("click", () => shiftEditedTaskWeek(1));
  taskDeleteButton?.addEventListener("click", openTaskDeleteConfirmation);
  taskDeleteCancelButton?.addEventListener("click", () => closeTaskDeleteConfirmation());
  taskDeleteConfirmButton?.addEventListener("click", () => {
    if (!editingTaskId) {
      return;
    }
    const result = deleteOrdinaryTask(editingTaskId);
    if (!result.ok) {
      closeTaskDeleteConfirmation({ restoreFocus: false });
      setEditSaveStatus("error", "Не удалось сохранить");
      if (taskEditSubmitError) {
        taskEditSubmitError.textContent = "Не удалось удалить задачу. Попробуйте ещё раз.";
        taskEditSubmitError.hidden = false;
      }
      return;
    }
    closeTaskDeleteConfirmation({ restoreFocus: false });
    closeTaskEditDialog({ restoreFocus: false, force: true });
    showToast("Задача удалена");
  });
  recurrenceScopeCancel?.addEventListener("click", closeRecurrenceScope);
  for (const button of recurrenceScopeButtons) {
    button.addEventListener("click", () => {
      if (!editingRecurringRef) return;
      const { seriesId, originalDate } = editingRecurringRef;
      const scope = button.dataset.recurrenceScope;
      const action = recurrenceScopeAction;
      const wasStandalone = recurrenceScopeStandalone;
      let result;
      if (action === "delete") {
        result = deleteRecurring(seriesId, originalDate, scope);
      } else {
        result = applyRecurringEdit(seriesId, originalDate, getTaskEditDraftFromForm(), scope);
      }
      if (!result.ok) {
        closeRecurrenceScope();
        if (result.reason === "validation") showTaskEditErrors(result.errors ?? {});
        setEditSaveStatus("error", "Не удалось сохранить");
        return;
      }
      closeRecurrenceScope({ restoreFocus: wasStandalone });
      if (!wasStandalone) {
        closeTaskEditDialog({ restoreFocus: false, force: true });
      }
      showToast(action === "delete" ? "Повторение удалено" : "Изменения сохранены");
    });
  }

  taskEditDialog?.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !taskDeleteOverlay?.hidden) {
      return;
    }
    const focusable = [...taskEditDialog.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])',
    )].filter((element) => !element.hidden);
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  function trapFocusInTopDialog(event) {
    if (event.key !== "Tab") return;
    const visibleOverlays = [...document.querySelectorAll(
      ".modal-overlay:not([hidden]), .blocking-overlay:not([hidden])",
    )];
    const overlay = visibleOverlays.at(-1);
    const dialog = overlay?.querySelector('[role="dialog"], [role="alertdialog"]');
    if (!dialog) return;
    const focusable = [...dialog.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])',
    )].filter((element) => !element.hidden && element.getAttribute("aria-hidden") !== "true");
    if (focusable.length === 0) {
      event.preventDefault();
      dialog.focus?.({ preventScroll: true });
      return;
    }
    const first = focusable[0];
    const last = focusable.at(-1);
    if (!dialog.contains(document.activeElement)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      first.focus({ preventScroll: true });
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      event.stopImmediatePropagation();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      event.stopImmediatePropagation();
      first.focus({ preventScroll: true });
    }
  }

  function closeActiveNoteEditor() {
    if (activeView !== "notes" || !notesList) return false;
    const card = notesList.querySelector(".note-card.is-expanded, .note-card.is-draft");
    if (!card) return false;
    const noteId = card.dataset.noteId;
    clearTimeout(noteSaveTimers.get(noteId));
    noteSaveTimers.delete(noteId);
    let result = { ok: true, id: noteId };
    if (card.dataset.dirty === "true" || noteId === "draft") {
      result = saveNoteEditor(card, { collapse: true });
      if (!result.ok) return false;
    } else {
      expandedNoteIds.delete(noteId);
    }
    if (noteId === "draft" && result.skipped) noteDraft = null;
    expandedNoteIds.delete(noteId);
    renderNotes();
    const restoredId = result.id && result.id !== "draft" ? result.id : noteId;
    const returnTarget = restoredId !== "draft"
      ? notesList.querySelector(`[data-note-expand="${CSS.escape(restoredId)}"]`)
      : createNoteButton;
    (returnTarget ?? createNoteButton)?.focus({ preventScroll: true });
    return true;
  }

  document.addEventListener("keydown", trapFocusInTopDialog, true);

  firstRunHints?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-dismiss-hint]");
    if (!button) return;
    const result = dismissFirstRunHint(button.dataset.dismissHint);
    if (!result.ok) showStorageError();
  });

  deleteAllDataButton?.addEventListener("click", (event) => openDeleteAllDataDialog(event.currentTarget));
  deleteAllDataCloseButton?.addEventListener("click", () => closeDeleteAllDataDialog());
  deleteAllDataCancelButton?.addEventListener("click", () => closeDeleteAllDataDialog());
  deleteAllDataOverlay?.addEventListener("click", (event) => {
    if (event.target === deleteAllDataOverlay) closeDeleteAllDataDialog();
  });
  deleteAllDataConfirmation?.addEventListener("input", () => {
    if (deleteAllDataConfirmButton) {
      deleteAllDataConfirmButton.disabled = deleteAllDataConfirmation.value !== "УДАЛИТЬ";
    }
    if (deleteAllDataError) {
      deleteAllDataError.hidden = true;
      deleteAllDataError.textContent = "";
    }
  });
  deleteAllDataForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (deleteAllDataConfirmation?.value !== "УДАЛИТЬ") return;
    const result = repository.remove();
    if (!result.ok) {
      showStorageError();
      if (deleteAllDataError) {
        deleteAllDataError.textContent = "Не удалось удалить данные из браузера. Попробуйте ещё раз.";
        deleteAllDataError.hidden = false;
      }
      return;
    }
    closeDeleteAllDataDialog({ restoreFocus: false });
    resetRuntimeToFirstRun();
    showView("planner");
    showToast("Все данные удалены");
  });
  deleteAllDataDialog?.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = [...deleteAllDataDialog.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
    )].filter((element) => !element.hidden);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }
    if (deleteAllDataOverlay && !deleteAllDataOverlay.hidden) {
      event.preventDefault();
      closeDeleteAllDataDialog();
    } else if (allTasksDeleteOverlay && !allTasksDeleteOverlay.hidden) {
      event.preventDefault();
      closeAllTasksDeleteConfirmation();
    } else if (noteDeleteOverlay && !noteDeleteOverlay.hidden) {
      event.preventDefault();
      closeNoteDeleteConfirmation();
    } else if (archiveDeleteOverlay && !archiveDeleteOverlay.hidden) {
      event.preventDefault();
      closeArchiveDeleteConfirmation();
    } else if (archiveRestoreOverlay && !archiveRestoreOverlay.hidden) {
      event.preventDefault();
      closeArchiveRestoreDialog();
    } else if (recurrenceScopeOverlay && !recurrenceScopeOverlay.hidden) {
      event.preventDefault();
      closeRecurrenceScope();
    } else if (taskDeleteOverlay && !taskDeleteOverlay.hidden) {
      event.preventDefault();
      closeTaskDeleteConfirmation();
    } else if (taskEditOverlay && !taskEditOverlay.hidden) {
      event.preventDefault();
      closeTaskEditDialog();
    } else if (taskCreateOverlay && !taskCreateOverlay.hidden) {
      event.preventDefault();
      closeTaskCreateDialog();
    } else if (closeActiveNoteEditor()) {
      event.preventDefault();
    }
  });

  for (const button of weekActionButtons) {
    button.addEventListener("click", () => {
      if (button.dataset.weekAction === "previous") {
        navigateCalendarWeek(-1);
      } else if (button.dataset.weekAction === "next") {
        navigateCalendarWeek(1);
      } else {
        goToCurrentWeek();
      }
    });
  }

  weekDays?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-date]");
    if (button) {
      selectCalendarDate(button.dataset.date);
    }
  });

  undatedToggle?.addEventListener("click", () => {
    setUndatedPanelCollapsed(!calendarUiState.undatedCollapsed);
  });

  dayTimelineScroll?.addEventListener("scroll", () => {
    calendarUiState.dayScrollTop = dayTimelineScroll.scrollTop;
  });

  window.addEventListener("myweekplanner:statechange", () => {
    if (dayTimelineScroll) {
      calendarUiState.dayScrollTop = dayTimelineScroll.scrollTop;
    }
    renderPlanner({ scrollMode: "preserve" });
    renderArchive();
    renderAllTasks();
    renderSettings();
    if (activeView === "notes") renderNotes();
  });

  resetCorruptDataButton?.addEventListener("click", () => {
    const confirmed = window.confirm(
      "Удалить повреждённые локальные данные? Восстановить их после удаления будет невозможно.",
    );
    if (!confirmed) {
      return;
    }

    const result = repository.remove();
    if (!result.ok) {
      showStorageError();
      return;
    }

    resetRuntimeToFirstRun();
  });

  function getHeading(view) {
    const labelledBy = view.getAttribute("aria-labelledby");
    return labelledBy ? document.getElementById(labelledBy) : null;
  }

  function updateNavigationState(nextView) {
    for (const button of viewButtons) {
      const isCurrent = button.dataset.viewTarget === nextView;
      const isSectionNavigation = button.classList.contains("nav-button");

      if (isSectionNavigation && isCurrent) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    }
  }

  function showView(nextView, trigger = null) {
    if (!views.has(nextView) || isDataBlocked) {
      return;
    }

    if (activeView === "planner" && nextView !== "planner" && dayTimelineScroll) {
      calendarUiState.dayScrollTop = dayTimelineScroll.scrollTop;
    }
    if (activeView === "notes" && nextView !== "notes") {
      flushNoteEditors();
      noteFocusRestore = null;
    }

    for (const [name, view] of views) {
      view.hidden = name !== nextView;
    }

    activeView = nextView;
    document.body.dataset.activeView = activeView;
    document.title = VIEW_TITLES[nextView];
    updateNavigationState(nextView);

    if (trigger) {
      const heading = getHeading(views.get(nextView));
      heading?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    if (statusRegion) {
      statusRegion.textContent = `Открыт раздел «${VIEW_NAMES[nextView]}»`;
    }

    if (nextView === "planner") {
      scheduleTimelineScroll("preserve");
    } else if (nextView === "all-tasks") {
      renderAllTasks();
    } else if (nextView === "archive") {
      renderArchive();
    } else if (nextView === "notes") {
      renderNotes();
    } else if (nextView === "settings") {
      renderSettings();
    }
  }

  for (const button of viewButtons) {
    button.addEventListener("click", () => {
      showView(button.dataset.viewTarget, button);
    });
  }

  window.MyWeekPlanner = Object.freeze({
    constants: Object.freeze({
      schemaVersion: SCHEMA_VERSION,
      storageKey: STORAGE_KEY,
      timeZone: TIME_ZONE,
      descriptionLimit: DESCRIPTION_LIMIT,
      titleLimit: TITLE_LIMIT,
      generatedTitleLimit: GENERATED_TITLE_LIMIT,
      autosaveDelay: AUTOSAVE_DELAY,
      noteAutosaveDelay: NOTE_AUTOSAVE_DELAY,
      orderStep: ORDER_STEP,
      weekDragHoverDelay: WEEK_DRAG_HOVER_DELAY,
    }),
    dates: Object.freeze({
      isCalendarDate,
      parseCalendarDate,
      formatCalendarDate,
      addCalendarDays,
      getCalendarWeekday,
      getWeekStart,
      getWeekDates,
      compareCalendarDates,
      getMoscowDate,
      getMoscowHour,
      formatSelectedDate,
      formatWeekRange,
    }),
    calendar: Object.freeze({
      getUiState: getCalendarUiState,
      selectDate: selectCalendarDate,
      navigateWeek: navigateCalendarWeek,
      goToCurrentWeek,
      setUndatedPanelCollapsed,
      render: renderPlanner,
    }),
    tasks: Object.freeze({
      generateTitle: generateTaskTitle,
      validateDraft: validateTaskDraft,
      create: createOrdinaryTask,
      openCreate: openTaskCreateDialog,
      validateEditDraft: validateTaskEditDraft,
      update: updateOrdinaryTask,
      remove: deleteOrdinaryTask,
      complete: completeOrdinaryTask,
      undoCompletion: undoOrdinaryTaskCompletion,
      restoreArchived: restoreArchivedTask,
      deleteArchived: deleteArchivedTask,
      openEdit: openTaskEditDialog,
      getEditSaveAttemptCount: () => editSaveAttemptCount,
      move: moveOrdinaryTask,
      getContainerTasks: (date, hour) =>
        cloneValue(getContainerTasks(appState, date, hour)),
    }),
    recurrence: Object.freeze({
      validateDraft: validateRecurrenceDraft,
      create: createRecurrenceSeries,
      occursOnDate: seriesOccursOnDate,
      generateInstances: (rangeStart, rangeEnd) =>
        cloneValue(generateRecurringInstances(rangeStart, rangeEnd, appState)),
      getItemsForDate: (date) => cloneValue(getCalendarItemsForDate(appState, date)),
      findInstance: (seriesId, originalDate) => cloneValue(findRecurringInstance(seriesId, originalDate)),
      applyEdit: applyRecurringEdit,
      remove: deleteRecurring,
      toggleCompletion: toggleRecurringCompletion,
      move: moveRecurringInstance,
      convertTask: convertTaskToRecurrence,
      openEdit: openRecurringEditDialog,
    }),
    rollover: Object.freeze({
      prepare: prepareWeeklyRollover,
      run: runWeeklyRollover,
    }),
    allTasks: Object.freeze({
      getActive: () => cloneValue(getAllActiveTasks()),
      getGroups: () => cloneValue(groupAllTasks(getAllActiveTasks())),
      getUiState: () => cloneValue(allTasksUiState),
      navigateWeek: navigateAllTasksWeek,
      goToCurrentWeek: goToCurrentAllTasksWeek,
      render: renderAllTasks,
    }),
    notes: Object.freeze({
      validateDraft: validateNoteDraft,
      save: saveNoteRecord,
      remove: deleteNote,
      render: renderNotes,
      getSorted: () => cloneValue([...appState.notes].sort((left, right) =>
        right.updatedAt.localeCompare(left.updatedAt) ||
        right.createdAt.localeCompare(left.createdAt) ||
        left.id.localeCompare(right.id),
      )),
    }),
    createEmptyState,
    validateState,
    createStateRepository,
    createUniqueId,
    collectStateIds,
    getState,
    replaceState,
    updateState,
    saveState,
    getInitialLoadStatus: () => initialLoadStatus,
    isDataBlocked: () => isDataBlocked,
  });

  if (!isDataBlocked) {
    runWeeklyRollover(todayAtLaunch);
  }

  renderPlanner({ scrollMode: "target" });
  renderAllTasks();
  renderNotes();
  showView(activeView);
})();
