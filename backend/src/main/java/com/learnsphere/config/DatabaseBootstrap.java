package com.learnsphere.config;

import com.learnsphere.model.User;
import com.learnsphere.service.UserService;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DatabaseBootstrap implements ApplicationRunner {
    private final JdbcTemplate jdbc;
    private final UserService users;
    private final Environment environment;

    public DatabaseBootstrap(JdbcTemplate jdbc, UserService users, Environment environment) {
        this.jdbc = jdbc;
        this.users = users;
        this.environment = environment;
    }

    @Override
    public void run(ApplicationArguments args) {
        ensureColumn("users", "institute_code", "VARCHAR(32) NOT NULL DEFAULT 'INDEPENDENT'");
        ensureColumn("live_classes", "description", "TEXT NULL");
        ensureColumn("live_classes", "resources_json", "JSON NULL");
        ensureColumn("assignments", "topic", "VARCHAR(200) NULL");
        ensureColumn("assignments", "attachment_url", "VARCHAR(1000) NULL");
        ensureColumn("assignment_submissions", "file_name", "VARCHAR(255) NULL");
        ensureColumn("assignment_submissions", "submission_type", "VARCHAR(50) NOT NULL DEFAULT 'FILE_UPLOAD'");
        ensureColumn("assignment_submissions", "github_repo_url", "VARCHAR(500) NULL");
        ensureColumn("assignment_submissions", "github_commit_pr_url", "VARCHAR(500) NULL");
        ensureColumn("assignment_submissions", "external_project_url", "VARCHAR(500) NULL");
        ensureColumn("assignment_submissions", "code_content", "MEDIUMTEXT NULL");
        ensureColumn("exams", "tutor_id", "VARCHAR(64) NULL");
        ensureColumn("exams", "category", "VARCHAR(32) NOT NULL DEFAULT 'Exam'");
        ensureColumn("exams", "technology", "VARCHAR(120) NULL");
        ensureColumn("exams", "negative_mark_ratio", "DECIMAL(4,3) NOT NULL DEFAULT 0.250");
        ensureColumn("question_banks", "course_id", "VARCHAR(64) NULL");
        ensureColumn("question_banks", "created_by_id", "VARCHAR(64) NULL");
        ensureColumn("study_materials", "batch_name", "VARCHAR(100) NULL");
        ensureColumn("batches", "academic_year_label", "VARCHAR(50) NULL");
        ensureColumn("batches", "owner_tutor_id", "VARCHAR(64) NULL");
        ensureForeignKey("batches", "fk_batches_owner_tutor",
                "FOREIGN KEY (owner_tutor_id) REFERENCES users(id) ON DELETE CASCADE");
        ensureColumn("interview_sessions", "session_data_json", "JSON NULL");
        ensureColumn("coding_questions", "category", "VARCHAR(150) NULL");
        ensureColumn("coding_questions", "sample_input", "TEXT NULL");
        ensureColumn("coding_questions", "sample_output", "TEXT NULL");
        ensureColumn("code_execution_results", "result_json", "JSON NULL");
        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS individual_tutor_students (
              tutor_id VARCHAR(64) NOT NULL,
              student_id VARCHAR(64) NOT NULL,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (tutor_id, student_id),
              FOREIGN KEY (tutor_id) REFERENCES users(id) ON DELETE CASCADE,
              FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """);
        jdbc.update(
            """
            INSERT IGNORE INTO institutes (id, code, name, email, status)
            VALUES ('independent-workspace', 'INDEPENDENT', 'Independent Tutor Workspace',
                    'independent@learnsphere.local', 'Active')
            """);
        jdbc.update("UPDATE institutes SET status = 'Active' WHERE code = 'INDEPENDENT'");

        List.of(
                new String[]{"SUPER_ADMIN", "Super Admin"},
                new String[]{"INSTITUTE_ADMIN", "Institute Admin"},
                new String[]{"TUTOR", "Tutor"},
                new String[]{"STUDENT", "Student"})
            .forEach(role -> jdbc.update(
                "INSERT IGNORE INTO roles (code, name) VALUES (?, ?)",
                role[0],
                role[1]));
        List.of(
                new String[]{"java", "Java", "17"},
                new String[]{"python", "Python", "3"},
                new String[]{"javascript", "JavaScript", "Node.js"},
                new String[]{"cpp", "C++", "17"},
                new String[]{"c", "C", "17"},
                new String[]{"sql", "SQL", "MySQL"},
                new String[]{"typescript", "TypeScript", "Node.js"},
                new String[]{"php", "PHP", "8"})
            .forEach(language -> jdbc.update(
                "INSERT IGNORE INTO programming_languages (code, display_name, runtime_version) VALUES (?, ?, ?)",
                language[0],
                language[1],
                language[2]));

        seedLearningContent();

        String email = environment.getProperty("BOOTSTRAP_ADMIN_EMAIL", "").trim();
        String password = environment.getProperty("BOOTSTRAP_ADMIN_PASSWORD", "");
        if (email.isEmpty() && password.isEmpty()) return;
        if (email.isEmpty() || password.length() < 12 || !email.contains("@")) {
            throw new IllegalStateException(
                "Set a valid BOOTSTRAP_ADMIN_EMAIL and a BOOTSTRAP_ADMIN_PASSWORD of at least 12 characters.");
        }
        Integer userCount = jdbc.queryForObject("SELECT COUNT(*) FROM users", Integer.class);
        if (userCount == null || userCount != 0) return;

        User admin = new User();
        admin.setFirstName("Super");
        admin.setLastName("Admin");
        admin.setEmail(email);
        admin.setUsername(email.substring(0, email.indexOf('@')));
        admin.setPassword(password);
        admin.setRole("SUPER_ADMIN");
        admin.setInstituteId("SYSTEM");
        admin.setStatus("Active");
        users.registerUser(admin);
    }

    private void seedLearningContent() {
        List<SeedQuestion> questions = List.of(
            new SeedQuestion("starter-java-001", "Java", "Beginner",
                "Which Java collection preserves insertion order and allows duplicate elements?",
                List.of("HashSet", "ArrayList", "TreeSet", "HashMap"), 1,
                "ArrayList preserves insertion order and permits duplicates."),
            new SeedQuestion("starter-java-002", "Java", "Intermediate",
                "What is the contract between equals() and hashCode()?",
                List.of("Equal objects must have equal hash codes", "Hash codes must be unique",
                    "equals() must compare object identity", "hashCode() must return a positive number"), 0,
                "If two objects are equal according to equals(), they must return the same hash code."),
            new SeedQuestion("starter-java-003", "Java", "Beginner",
                "Which keyword prevents a class from being subclassed?",
                List.of("static", "final", "volatile", "transient"), 1,
                "A final class cannot be extended."),
            new SeedQuestion("starter-java-004", "Java", "Intermediate",
                "Which statement about a Java interface is correct?",
                List.of("It can never contain implemented methods", "A class can implement multiple interfaces",
                    "It can be instantiated directly", "It must declare a constructor"), 1,
                "A Java class may implement multiple interfaces."),
            new SeedQuestion("starter-python-001", "Python", "Beginner",
                "Which Python type is immutable?",
                List.of("list", "dict", "set", "tuple"), 3,
                "A tuple cannot be changed after it is created."),
            new SeedQuestion("starter-python-002", "Python", "Intermediate",
                "What does a Python generator yield?",
                List.of("All values at once as a list", "Values lazily as they are requested",
                    "Only integer values", "A database cursor"), 1,
                "Generators produce values lazily, which can reduce memory use."),
            new SeedQuestion("starter-python-003", "Python", "Beginner",
                "What is the result of bool([]) in Python?",
                List.of("True", "False", "None", "An exception"), 1,
                "Empty containers are falsey in Python."),
            new SeedQuestion("starter-react-001", "React.js", "Beginner",
                "Which React hook is used to store component state?",
                List.of("useMemo", "useState", "useRef", "useId"), 1,
                "useState adds local state to a function component."),
            new SeedQuestion("starter-react-002", "React.js", "Intermediate",
                "Why should list elements have stable keys?",
                List.of("To encrypt their contents", "To help React match items between renders",
                    "To prevent CSS from loading", "To make every render synchronous"), 1,
                "Stable keys help React identify items when a list changes."),
            new SeedQuestion("starter-react-003", "React.js", "Beginner",
                "When does a useEffect with an empty dependency array normally run?",
                List.of("After every render", "After the initial mount", "Only after a click",
                    "Before the component renders"), 1,
                "An empty dependency array schedules the effect after the initial mount."),
            new SeedQuestion("starter-sql-001", "SQL", "Beginner",
                "Which SQL clause filters grouped rows after aggregation?",
                List.of("WHERE", "HAVING", "ORDER BY", "LIMIT"), 1,
                "HAVING filters groups after GROUP BY and aggregation."),
            new SeedQuestion("starter-sql-002", "SQL", "Intermediate",
                "What does a LEFT JOIN return?",
                List.of("Only matching rows from both tables", "All right-table rows and matching left rows",
                    "All left-table rows and matching right rows when available",
                    "A Cartesian product of both tables"), 2,
                "A LEFT JOIN retains every row from the left side."),
            new SeedQuestion("starter-sql-003", "SQL", "Beginner",
                "Which function counts non-NULL values in a column?",
                List.of("COUNT(column)", "SUM(column)", "TOTAL(column)", "SIZE(column)"), 0,
                "COUNT(column) excludes NULL values; COUNT(*) counts rows."),
            new SeedQuestion("starter-fundamentals-001", "Computer Science", "Beginner",
                "Which data structure follows the first-in, first-out rule?",
                List.of("Stack", "Queue", "Tree", "Heap"), 1,
                "A queue removes items in the order they were added."),
            new SeedQuestion("starter-fundamentals-002", "Computer Science", "Intermediate",
                "What is the time complexity of binary search on a sorted array?",
                List.of("O(1)", "O(log n)", "O(n)", "O(n log n)"), 1,
                "Binary search halves the remaining search interval on each step."),
            new SeedQuestion("starter-fundamentals-003", "Computer Science", "Beginner",
                "Which HTTP method is conventionally used to retrieve a resource?",
                List.of("POST", "PATCH", "GET", "DELETE"), 2,
                "GET is used to retrieve a representation of a resource."),
            new SeedQuestion("starter-spring-boot-001", "Spring Boot", "Beginner",
                "Which annotation combines @Controller and @ResponseBody for REST endpoints?",
                List.of("@RestController", "@Repository", "@Configuration", "@ComponentScan"), 0,
                "@RestController marks a controller whose handler results are written to the response body."),
            new SeedQuestion("starter-spring-boot-002", "Spring Boot", "Intermediate",
                "Where should transaction boundaries for a Spring application normally be declared?",
                List.of("On a service-layer method", "On every entity field", "Only in application.properties",
                    "On the main method"), 0,
                "Service-layer transactions group related persistence operations into one unit of work."),
            new SeedQuestion("starter-spring-boot-003", "Spring Boot", "Beginner",
                "What is the primary purpose of Spring dependency injection?",
                List.of("To let the framework provide required collaborators",
                    "To compile Java source at runtime", "To replace all interfaces with classes",
                    "To store HTTP responses in a browser"), 0,
                "Dependency injection supplies configured components to the classes that need them."),
            new SeedQuestion("starter-spring-boot-004", "Spring Boot", "Intermediate",
                "How should an application-specific secret such as an API key be supplied?",
                List.of("Hard-code it in a controller", "Store it in version control",
                    "Inject it from protected runtime configuration", "Put it in a public static field"), 2,
                "Secrets should be supplied through protected runtime configuration, not committed to source."),
            new SeedQuestion("starter-aptitude-001", "Aptitude", "Beginner",
                "What is 12% of 250?",
                List.of("25", "30", "32", "36"), 1,
                "10% of 250 is 25 and 2% is 5, so 12% is 30."),
            new SeedQuestion("starter-aptitude-002", "Aptitude", "Intermediate",
                "Find the next number: 2, 6, 12, 20, 30, ...",
                List.of("36", "40", "42", "44"), 2,
                "The differences are 4, 6, 8, and 10; the next difference is 12."),
            new SeedQuestion("starter-aptitude-003", "Aptitude", "Beginner",
                "Two quantities are in the ratio 3:5 and sum to 64. What is the smaller quantity?",
                List.of("18", "24", "30", "40"), 1,
                "There are 8 equal parts; each is 8, so the smaller quantity is 3 x 8 = 24."),
            new SeedQuestion("starter-communication-001", "Communication Skills", "Beginner",
                "A teammate disagrees with your proposal. What is the most constructive first step?",
                List.of("Repeat your proposal more loudly", "Ask about their concerns and compare the evidence",
                    "End the discussion immediately", "Escalate without speaking to them"), 1,
                "Listening to the concern and comparing evidence keeps the discussion respectful and useful."),
            new SeedQuestion("starter-communication-002", "Communication Skills", "Beginner",
                "A project deadline is at risk. What should you communicate to stakeholders?",
                List.of("A clear status, impact, options, and next update",
                    "Nothing until the deadline passes", "Only that another team is responsible",
                    "A new date without explaining the risk"), 0,
                "A useful update is timely, specific about impact, and includes a next step."),
            new SeedQuestion("starter-communication-003", "Communication Skills", "Intermediate",
                "Which response best demonstrates active listening in a meeting?",
                List.of("Interrupt to suggest a solution", "Summarize the concern and confirm you understood it",
                    "Check messages while the person speaks", "Change the topic to your own work"), 1,
                "Summarizing and confirming the concern demonstrates attention before responding.")
        );
        for (SeedQuestion question : questions) {
            jdbc.update(
                """
                INSERT IGNORE INTO question_banks
                    (id, institute_id, course_id, created_by_id, topic, difficulty, question_type,
                     question_text, options_json, correct_option_index, explanation, marks)
                VALUES (?, 'SYSTEM', NULL, NULL, ?, ?, 'Multiple Choice', ?,
                        JSON_ARRAY(?, ?, ?, ?), ?, ?, 10)
                """,
                question.id(),
                question.topic(),
                question.difficulty(),
                question.text(),
                question.options().get(0),
                question.options().get(1),
                question.options().get(2),
                question.options().get(3),
                question.correctOptionIndex(),
                question.explanation());
        }

        List<SeedChallenge> challenges = List.of(
            new SeedChallenge("starter-java-sum-two", "Sum Two Integers", "java", "Beginner",
                "Read two integers and print their sum.", "Basic I/O", "Two integers separated by whitespace",
                "One integer: the sum", "4 7", "11",
                "import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    // Read input and print the result.\n  }\n}",
                List.of(new SeedCase("4 7", "11", false), new SeedCase("-3 5", "2", true))),
            new SeedChallenge("starter-java-reverse-string", "Reverse a String", "java", "Beginner",
                "Read one line of text and print its characters in reverse order.", "Strings", "One line of text",
                "The reversed text", "learn", "nrael",
                "import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    // Read a line and print it in reverse.\n  }\n}",
                List.of(new SeedCase("learn", "nrael", false), new SeedCase("abcde", "edcba", true))),
            new SeedChallenge("starter-java-count-vowels", "Count Vowels", "java", "Beginner",
                "Count the English vowels (a, e, i, o, u), ignoring letter case.", "Strings", "One line of text",
                "One integer: the vowel count", "LearnSphere", "4",
                "import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    // Count vowels without regard to case.\n  }\n}",
                List.of(new SeedCase("LearnSphere", "4", false), new SeedCase("rhythm", "0", true))),
            new SeedChallenge("starter-java-maximum-array", "Maximum in an Array", "java", "Beginner",
                "Read n followed by n integers and print the largest value.", "Arrays", "An integer n, then n integers",
                "One integer: the maximum", "5\n-4 9 2 0 7", "9",
                "import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    // Read n values and print the maximum.\n  }\n}",
                List.of(new SeedCase("5\n-4 9 2 0 7", "9", false), new SeedCase("3\n-5 -2 -8", "-2", true))),
            new SeedChallenge("starter-python-palindrome", "Palindrome Check", "python", "Beginner",
                "Read one word and print True if it reads the same forward and backward; otherwise print False.",
                "Strings", "One word", "True or False", "radar", "True",
                "def solve():\n    value = input().strip()\n    # Print True or False.\n\nif __name__ == '__main__':\n    solve()\n",
                List.of(new SeedCase("radar", "True", false), new SeedCase("learn", "False", true))),
            new SeedChallenge("starter-python-sum-digits", "Sum of Digits", "python", "Beginner",
                "Read a non-negative integer and print the sum of its digits.", "Arithmetic", "One non-negative integer",
                "One integer: the digit sum", "508", "13",
                "def solve():\n    value = input().strip()\n    # Print the sum of the digits.\n\nif __name__ == '__main__':\n    solve()\n",
                List.of(new SeedCase("508", "13", false), new SeedCase("999", "27", true))),
            new SeedChallenge("starter-python-fibonacci", "Nth Fibonacci Number", "python", "Beginner",
                "Read n and print F(n), where F(0)=0, F(1)=1, and each next value is the sum of the previous two.",
                "Loops", "One integer n (0 <= n <= 45)", "One integer: F(n)", "7", "13",
                "def solve():\n    n = int(input())\n    # Print the zero-indexed Fibonacci number.\n\nif __name__ == '__main__':\n    solve()\n",
                List.of(new SeedCase("7", "13", false), new SeedCase("0", "0", true))),
            new SeedChallenge("starter-python-word-frequency", "Word Character Frequencies", "python", "Intermediate",
                "Read one lowercase word and print each character count in alphabetical order as 'character=count', separated by spaces.",
                "Maps", "One lowercase word", "Sorted character counts", "banana", "a=3 b=1 n=2",
                "def solve():\n    word = input().strip()\n    # Print character counts in alphabetical order.\n\nif __name__ == '__main__':\n    solve()\n",
                List.of(new SeedCase("banana", "a=3 b=1 n=2", false),
                    new SeedCase("mississippi", "i=4 m=1 p=2 s=4", true))),
            new SeedChallenge("starter-javascript-sum-array", "Sum an Array", "javascript", "Beginner",
                "Read n followed by n integers and print their sum.", "Arrays", "An integer n, then n integers",
                "One integer: the sum", "4\n1 2 3 4", "10",
                "const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);\n// Parse the input and print the array sum.\n",
                List.of(new SeedCase("4\n1 2 3 4", "10", false), new SeedCase("3\n-2 0 5", "3", true))),
            new SeedChallenge("starter-javascript-unique-values", "Remove Duplicate Values", "javascript", "Beginner",
                "Read n followed by n integers and print unique values in their original order, separated by spaces.",
                "Arrays", "An integer n, then n integers", "Unique values in input order", "5\n1 2 1 3 2", "1 2 3",
                "const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);\n// Print unique values in their original order.\n",
                List.of(new SeedCase("5\n1 2 1 3 2", "1 2 3", false), new SeedCase("4\n4 4 4 4", "4", true))),
            new SeedChallenge("starter-javascript-count-words", "Count Words", "javascript", "Beginner",
                "Read a line and print the number of whitespace-separated words. An empty line contains zero words.",
                "Strings", "One line of text", "One integer: the word count", "learn sphere lms", "3",
                "const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n// Print the number of words.\n",
                List.of(new SeedCase("learn sphere lms", "3", false), new SeedCase("", "0", true))),
            new SeedChallenge("starter-javascript-factorial", "Factorial", "javascript", "Beginner",
                "Read n (0 <= n <= 18) and print n factorial.", "Arithmetic", "One integer n",
                "One integer: n!", "5", "120",
                "const fs = require('fs');\nconst n = Number(fs.readFileSync(0, 'utf8').trim());\n// Print n factorial.\n",
                List.of(new SeedCase("5", "120", false), new SeedCase("0", "1", true)))
        );
        for (SeedChallenge challenge : challenges) {
            jdbc.update(
                """
                INSERT IGNORE INTO coding_questions
                    (id, language_code, title, difficulty, description, category, input_format,
                     output_format, sample_input, sample_output, starter_templates_json)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, JSON_OBJECT(?, ?))
                """,
                challenge.id(),
                challenge.language(),
                challenge.title(),
                challenge.difficulty(),
                challenge.description(),
                challenge.category(),
                challenge.inputFormat(),
                challenge.outputFormat(),
                challenge.sampleInput(),
                challenge.sampleOutput(),
                challenge.language(),
                challenge.starterCode());
            for (int index = 0; index < challenge.testCases().size(); index++) {
                SeedCase testCase = challenge.testCases().get(index);
                jdbc.update(
                    """
                    INSERT IGNORE INTO coding_test_cases (id, question_id, input_data, expected_output, is_hidden)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    challenge.id() + "-case-" + (index + 1),
                    challenge.id(),
                    testCase.input(),
                    testCase.expectedOutput(),
                    testCase.hidden());
            }
        }
    }

    private record SeedQuestion(
        String id,
        String topic,
        String difficulty,
        String text,
        List<String> options,
        int correctOptionIndex,
        String explanation
    ) {}

    private record SeedChallenge(
        String id,
        String title,
        String language,
        String difficulty,
        String description,
        String category,
        String inputFormat,
        String outputFormat,
        String sampleInput,
        String sampleOutput,
        String starterCode,
        List<SeedCase> testCases
    ) {}

    private record SeedCase(String input, String expectedOutput, boolean hidden) {}

    private void ensureColumn(String table, String column, String definition) {
        Integer count = jdbc.queryForObject(
            """
            SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
            """,
            Integer.class,
            table,
            column);
        if (count != null && count == 0) {
            jdbc.execute("ALTER TABLE " + table + " ADD COLUMN " + column + " " + definition);
        }
    }

    private void ensureForeignKey(String table, String constraint, String definition) {
        Integer count = jdbc.queryForObject(
            """
            SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
             WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = ?
               AND CONSTRAINT_NAME = ? AND CONSTRAINT_TYPE = 'FOREIGN KEY'
            """,
            Integer.class,
            table,
            constraint);
        if (count != null && count == 0) {
            jdbc.execute("ALTER TABLE " + table + " ADD CONSTRAINT " + constraint + " " + definition);
        }
    }
}
